import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Camera, Globe, ChevronDown, Drone, Maximize, Minimize, Moon, Pause, Play, RotateCcw, SlidersHorizontal, Sun, Volume2, VolumeX, Trophy, Wind } from 'lucide-react';
import { FlightEngine } from './game/engine';
import { useI18n } from './i18n/context';
import { isLocale } from './i18n/locale';
import type { NoticeMessage } from './i18n/locale';
import { translateNotice } from './i18n/messages';
import type { MapLoadProgress } from './game/map-cache';
import { loadFlightCore } from './game/load-flight-core';
import { MAPS, getMapSpec } from './game/map-catalog';
import type { MapId } from './game/map-catalog';
import { EMPTY_TELEMETRY, formatTime } from './game/types';
import type { CameraMode, FlightMode, RaceMode, Status } from './game/types';
import type { GraphicsState } from './game/render-loop';
import ControlsGuide, { CompactControls } from './components/ControlsGuide';
import TelemetryBar from './components/TelemetryBar';
import Minimap from './components/Minimap';
import TouchControls from './components/TouchControls';
import AimControls from './components/AimControls';
import { PracticeChain, PracticeSummary } from './components/Practice';
import WeaponPanel from './components/WeaponPanel';
import DroneHangar from './components/DroneHangar';
import { getDroneSpec } from './game/drone-catalog';
import type { DroneId } from './game/drone-catalog';

import type { WindSettings } from './game/wind';
import { bestTimeKey, readBestTime } from './game/records';
import WindPanel, { WindSettingsDialog } from './components/WindPanel';
import PreferencesDialog from './components/PreferencesDialog';
import type { AdjustablePreferences } from './components/PreferencesDialog';
import { defaultFlightPreferences, readFlightPreferences, saveFlightPreferences } from './game/preferences';
import type { QualityPreset } from './game/graphics-quality';
import type { TouchSettings } from './components/touch-settings';

const MAP_SHORT_LABELS: Record<MapId, string> = {
  valley: '山谷', factory: '工厂', harbor: '海港', desert: '沙漠', downtown: '市中心', mountains: '山区',
};
const COMPACT_FLIGHT_SETTINGS_MEDIA = '(max-width: 980px), (pointer: coarse)';

export default function App() {
  const { locale, setLocale, t } = useI18n();
  const translateRef = useRef(t);
  translateRef.current = t;
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<FlightEngine | null>(null);
  const noticeTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hangarTrigger = useRef<HTMLButtonElement>(null);
  const guideTrigger = useRef<HTMLButtonElement>(null);
  const preferencesTrigger = useRef<HTMLButtonElement>(null);
  const flightSettingsTrigger = useRef<HTMLButtonElement>(null);
  const flightSettingsPanel = useRef<HTMLDivElement>(null);
  const [flightSettingsExpanded, setFlightSettingsExpanded] = useState(true);
  const [initialPreferences] = useState(() => {
    try { return readFlightPreferences(localStorage); } catch { return defaultFlightPreferences(); }
  });
  const [status, setStatus] = useState<Status>('ready');
  const [telemetry, setTelemetry] = useState(EMPTY_TELEMETRY);
  const [mode, setMode] = useState<RaceMode>(initialPreferences.mode);
  const [flightMode, setFlightMode] = useState<FlightMode>(initialPreferences.flightMode);
  const [cameraMode, setCameraMode] = useState<CameraMode>(initialPreferences.cameraMode);
  const [sound, setSound] = useState(initialPreferences.sound);
  const [night, setNight] = useState(initialPreferences.night);
  const [fullscreen, setFullscreen] = useState(false);
  const [guide, setGuide] = useState(false);
  const [hangar, setHangar] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>(initialPreferences.qualityPreset);
  const [sceneQuality, setSceneQuality] = useState(initialPreferences.qualityPreset);
  const [touchSettings, setTouchSettings] = useState<TouchSettings>(initialPreferences.touch);
  const [restartSerial, setRestartSerial] = useState(0);
  const startAfterRebuild = useRef(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [windSettings, setWindSettings] = useState<WindSettings>(initialPreferences.windSettings);
  const [droneId, setDroneId] = useState<DroneId>(initialPreferences.droneId);
  const [mapId, setMapId] = useState<MapId>(initialPreferences.mapId);
  const [notice, setNotice] = useState<NoticeMessage>('');
  const [error, setError] = useState<NoticeMessage>('');
  const [graphics, setGraphics] = useState<GraphicsState>('ready');
  const [loaded, setLoaded] = useState(false);
  const [mapProgress, setMapProgress] = useState<MapLoadProgress<MapId>>({ ready: [], current: null, total: MAPS.length });
  const [best, setBest] = useState<Record<string, number>>({});
  const [finishedRecordKey, setFinishedRecordKey] = useState<string | null>(null);
  const settingsLocked = status === 'flying' || status === 'paused';
  const modalOpen = hangar || guide || weatherOpen || preferencesOpen;
  const graphicsReady = graphics === 'ready' && !error;
  const selectedDrone = getDroneSpec(droneId);
  const selectedMap = getMapSpec(mapId);
  const settings = useRef({ mode, flightMode, droneId, windSettings, night, sound, cameraMode, mapId, qualityPreset, obscured: modalOpen });
  settings.current = { mode, flightMode, droneId, windSettings, night, sound, cameraMode, mapId, qualityPreset, obscured: modalOpen };
  // Keyboard restart and both finish-screen actions start a new run. Resume
  // continues the old run and must never trigger this scene rebuild.
  const startFlight = () => {
    const game = engine.current;
    if (!game) return;
    const preset = settings.current.qualityPreset;
    if (game.qualityPreset === preset) {
      game.start();
      return;
    }
    game.pause();
    startAfterRebuild.current = true;
    setLoaded(false);
    setSceneQuality(preset);
  };
  const personalBest = useMemo(() => {
    const cached = best[bestTimeKey(droneId, flightMode, windSettings, mapId)];
    if (cached !== undefined) return cached;
    try { return readBestTime(localStorage, droneId, flightMode, windSettings, mapId); } catch { return null; }
  }, [best, droneId, flightMode, windSettings, mapId]);
  const notify = (message: NoticeMessage) => {
    setNotice(message); clearTimeout(noticeTimeout.current);
    noticeTimeout.current = setTimeout(() => setNotice(''), 3600);
  };
  useEffect(() => {
    try {
      setStorageAvailable(saveFlightPreferences(localStorage, { version: 1, mapId, droneId, mode, flightMode,
        cameraMode, windSettings, night, sound, qualityPreset, touch: touchSettings }));
    } catch { setStorageAvailable(false); }
  }, [mapId, droneId, mode, flightMode, cameraMode, windSettings, night, sound, qualityPreset, touchSettings]);
  useEffect(() => {
    let cancelled = false;
    const loading = new AbortController();
    const loadingStarted = performance.now();
    const restart = startAfterRebuild.current;
    startAfterRebuild.current = false;
    let game: FlightEngine | null = null;
    setLoaded(false); setError(''); setGraphics('ready'); setNotice(''); setFinishedRecordKey(null);
    setMapProgress({ ready: [], current: null, total: MAPS.length });
    setStatus('ready');
    const map = getMapSpec(settings.current.mapId);
    setTelemetry({ ...EMPTY_TELEMETRY, position: { ...map.spawn }, yaw: map.spawnYaw });
    clearTimeout(noticeTimeout.current);
    void (async () => {
      if (cancelled || !host.current) return;
      try {
        game = await FlightEngine.create(host.current, {
          restart: startFlight,
          telemetry: value => { if (!cancelled) setTelemetry(value); },
          status: value => {
            if (cancelled) return;
            setStatus(value);
            if (value === 'ready') setSceneQuality(settings.current.qualityPreset);
            if (value === 'flying' && window.matchMedia(COMPACT_FLIGHT_SETTINGS_MEDIA).matches) {
              if (flightSettingsPanel.current?.contains(document.activeElement)) {
                flightSettingsTrigger.current?.focus({ preventScroll: true });
              }
              setFlightSettingsExpanded(false);
            }
          },
          notice: value => { if (!cancelled) notify(value); },
          cameraMode: value => { if (!cancelled) setCameraMode(value); },
          graphics: value => { if (!cancelled) setGraphics(value); },
          failure: value => { if (!cancelled) setError(value); },
          finish: seconds => {
            if (cancelled || !game || engine.current !== game) return;
            const currentMode = game.flightMode;
            const currentDrone = game.droneId;
            const weather = game.windSettings;
            const currentMap = game.mapId;
            const key = bestTimeKey(currentDrone, currentMode, weather, currentMap);
            setFinishedRecordKey(key);
            if (!game.recordEligible) return;
            setBest(current => {
              let previousBest: number | null = Object.hasOwn(current, key) ? current[key] : null;
              try { previousBest ??= readBestTime(localStorage, currentDrone, currentMode, weather, currentMap); } catch { /* Optional storage. */ }
              if (previousBest !== null && previousBest <= seconds) return current;
              try { localStorage.setItem(key, String(seconds)); } catch { /* Optional personal record. */ }
              return { ...current, [key]: seconds };
            });
          },
        }, loadFlightCore(), settings.current.mapId, loading.signal, loadingStarted, sceneQuality);
        if (cancelled) { game.dispose(); return; }
        engine.current = game;
        const translate = translateRef.current;
        game.setAccessibleLabel(translate('三维{name}飞行画面，支持键盘、鼠标和触屏手势操作', { name: translate(getMapSpec(game.mapId).name) }));
        const current = settings.current;
        game.mode = current.mode; game.flightMode = current.flightMode;
        game.setDrone(current.droneId);
        game.setWind(current.windSettings); game.setNight(current.night); game.setCameraMode(current.cameraMode);
        game.setObscured(current.obscured);
        await game.preloadMaps(progress => { if (!cancelled) setMapProgress(progress); });
        if (cancelled) return;
        setNotice(''); clearTimeout(noticeTimeout.current);
        setLoaded(true);
        if (restart && !settings.current.obscured && !document.hidden && document.hasFocus()) game.start();
      } catch (failure) {
        game?.dispose();
        if (engine.current === game) engine.current = null;
        if (!cancelled) setError(failure instanceof Error && (failure.message.startsWith('图形连接已中断') || failure.message.startsWith('飞行画面遇到错误'))
          ? failure.message
          : failure instanceof Error && failure.message.startsWith('飞行模块加载失败')
          ? '飞行模块加载失败。请刷新页面，并使用支持 WebAssembly 的新版浏览器。'
          : failure instanceof Error && failure.message.startsWith('地图纹理加载失败')
          ? { key: '地图纹理加载失败：{asset}。请检查网络连接后重新加载。', params: { asset: failure.message.replace('地图纹理加载失败：', '') } }
          : '当前浏览器无法启动 3D 画面。请启用硬件加速，或使用支持 WebGL 2 的新版 Chrome、Edge 或 Safari。');
      }
    })();
    return () => {
      cancelled = true; loading.abort(); clearTimeout(noticeTimeout.current); game?.dispose();
      if (engine.current === game) engine.current = null;
    };
  }, [sceneQuality, restartSerial]);
  useEffect(() => {
    const game = engine.current;
    if (!loaded || !sound || !game) return;
    // Restored sound is only a preference. Create/resume audio inside the next
    // real input handler, never as a side effect of loading or restoring state.
    const stopListening = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
    const unlock = () => {
      stopListening();
      if (engine.current !== game) return;
      void game.audio.enable(true).catch(() => {
        if (engine.current === game && settings.current.sound) { setSound(false); notify('浏览器暂未允许声音播放'); }
      });
    };
    window.addEventListener('pointerdown', unlock, { capture: true, once: true });
    window.addEventListener('keydown', unlock, { capture: true, once: true });
    return stopListening;
  }, [loaded, sound]);
  useEffect(() => { if (engine.current) { engine.current.mode = mode; engine.current.flightMode = flightMode; } }, [mode, flightMode, loaded]);
  useEffect(() => { engine.current?.setWind(windSettings); }, [windSettings, loaded]);
  useEffect(() => { engine.current?.setNight(night); }, [night, loaded]);
  useEffect(() => { engine.current?.setObscured(modalOpen); }, [modalOpen, loaded]);
  useEffect(() => {
    engine.current?.setAccessibleLabel(t('三维{name}飞行画面，支持键盘、鼠标和触屏手势操作', { name: t(selectedMap.name) }));
  }, [t, mapId, loaded, selectedMap.name]);
  useEffect(() => {
    const switchDayNight = (event: KeyboardEvent) => {
      if (event.code !== 'KeyN' || event.repeat || event.isComposing || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('dialog[open], input, textarea, select, [role="textbox"]'))) return;
      event.preventDefault();
      setNight(current => !current);
    };
    window.addEventListener('keydown', switchDayNight);
    return () => window.removeEventListener('keydown', switchDayNight);
  }, []);
  useEffect(() => { const listener = () => setFullscreen(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', listener); return () => document.removeEventListener('fullscreenchange', listener); }, []);
  const action = () => { if (status === 'paused' || status === 'flying') engine.current?.togglePause(); else startFlight(); };
  const openHangar = () => {
    hangarTrigger.current?.focus({ preventScroll: true });
    engine.current?.pause(); setHangar(true);
  };
  const openWeather = () => { engine.current?.pause(); setWeatherOpen(true); };
  const openPreferences = () => {
    preferencesTrigger.current?.focus({ preventScroll: true });
    engine.current?.pause(); setPreferencesOpen(true);
  };
  const applyPreferences = (next: AdjustablePreferences) => {
    const changedQuality = next.qualityPreset !== qualityPreset;
    const rebuild = changedQuality && status === 'ready';
    if (rebuild) {
      setLoaded(false);
      setSceneQuality(next.qualityPreset);
    } else if (changedQuality) {
      engine.current?.applyFlightResolution(next.qualityPreset);
    }
    if (!rebuild && next.sound !== sound) {
      const game = engine.current;
      void game?.audio.enable(next.sound).catch(() => {
        if (engine.current === game) { setSound(false); notify('浏览器暂未允许声音播放'); }
      });
    }
    setQualityPreset(next.qualityPreset); setTouchSettings(next.touch); setSound(next.sound);
    setPreferencesOpen(false);
    if (!rebuild) notify('设置已应用');
  };
  const resetPreferences = () => {
    const defaults = defaultFlightPreferences();
    setLoaded(false); setPreferencesOpen(false);
    setMapId(defaults.mapId); setDroneId(defaults.droneId); setMode(defaults.mode); setFlightMode(defaults.flightMode);
    setCameraMode(defaults.cameraMode); setWindSettings(defaults.windSettings); setNight(defaults.night); setSound(defaults.sound);
    setSceneQuality(defaults.qualityPreset); setQualityPreset(defaults.qualityPreset); setTouchSettings(defaults.touch); setRestartSerial(current => current + 1);
  };
  const applyWind = (settings: WindSettings) => {
    engine.current?.setWind(settings); setWindSettings(settings); setWeatherOpen(false);
    notify(settingsLocked ? '风况已更新 · 继续飞行体验风偏' : '风况已更新 · 准备起飞');
  };
  const applyDrone = (id: DroneId, returnToStart: boolean) => {
    const game = engine.current;
    if (!game) return;
    if (returnToStart) game.reset();
    if (!game.setDrone(id)) { notify('请先返回起点，再切换机型'); return; }
    setDroneId(game.droneId); setHangar(false);
    notify({ key: '已选用 {name} · 准备起飞', params: { name: getDroneSpec(game.droneId).name } });
  };
  const changeMode = (value: RaceMode) => { setMode(value); engine.current?.reset(); };
  const changeMap = (value: MapId) => {
    if (value === mapId || !loaded || !engine.current?.setMap(value)) return;
    clearTimeout(noticeTimeout.current); setNotice(''); setFinishedRecordKey(null); setMapId(value);
  };
  const toggleSound = () => {
    const enabled = !sound; const game = engine.current; setSound(enabled);
    void game?.audio.enable(enabled).catch(() => {
      if (engine.current === game && settings.current.sound === enabled) { setSound(false); notify('浏览器暂未允许声音播放'); }
    });
  };
  const toggleFullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { notify('此浏览器暂不支持全屏，可使用浏览器的全屏功能'); }
  };
  const next = selectedMap.checkpoints[telemetry.checkpoint];
  const distance = next ? Math.round(Math.hypot(next.position.x - telemetry.position.x, next.position.y - telemetry.position.y, next.position.z - telemetry.position.z)) : 0;
  const cameraLabels = { chase: '追尾视角', bomb: '俯视瞄准', fpv: '第一视角' };
  const nextCamera = cameraMode === 'chase' ? 'bomb' : cameraMode === 'bomb' ? 'fpv' : 'chase';

  return <div className={`app-shell${night ? ' night' : ''}`}>
    <header className="topbar">
      <a className="brand" href="./" aria-label={t('AEROFLOW 首页')}><Drone size={32} strokeWidth={1.8} /><span>AEROFLOW</span></a>
      <nav aria-label={t('主导航')}><button className={!guide ? 'nav-link selected' : 'nav-link'} onClick={() => setGuide(false)}>{t('飞行场')}</button><button ref={guideTrigger} className={`nav-link guide-entry${guide ? ' selected' : ''}`} onClick={() => { guideTrigger.current?.focus({ preventScroll: true }); engine.current?.pause(); setGuide(true); }}>{t('操作指南')}</button>
        <button ref={preferencesTrigger} className="preferences-entry" type="button" aria-label={t('打开设置')} title={t('设置')} aria-haspopup="dialog" aria-expanded={preferencesOpen} onClick={openPreferences}><SlidersHorizontal size={18} aria-hidden="true" /><span>{t('设置')}</span></button>
      </nav>
      <div className="header-actions"><label className="language-picker"><Globe size={16} aria-hidden="true" /><select aria-label={t("界面语言")} value={locale} onChange={event => { if (isLocale(event.target.value)) setLocale(event.target.value); }}><option value="zh" lang="zh-CN">中文</option><option value="ja" lang="ja">日本語</option><option value="en" lang="en">English</option></select></label><button ref={hangarTrigger} className="drone-hangar-toggle" type="button" aria-label={t('{name}，打开机库与参数', { name: t(selectedDrone.name) })} title={t('{name} · 机库与参数', { name: t(selectedDrone.name) })} aria-haspopup="dialog" aria-expanded={hangar} onClick={openHangar}><Drone size={16} aria-hidden="true" /><span className="hangar-entry-label">{t('机库')}</span><span className="hangar-entry-model">{t(selectedDrone.name)}</span><ChevronDown size={12} aria-hidden="true" /></button><button className="day-night-toggle" type="button" aria-label={night ? t('切换到日间') : t('切换到夜间')} aria-pressed={night} title={`N · ${night ? t('切换到日间') : t('切换到夜间')}`} onClick={() => setNight(current => !current)}>{night ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}<span>{night ? t('夜间') : t('日间')}</span></button><button className="icon-button" aria-label={sound ? t('关闭声音') : t('开启声音')} aria-pressed={sound} onClick={toggleSound}>{sound ? <Volume2 size={21} /> : <VolumeX size={21} />}</button><span className="vertical-rule" /><button className="icon-button" aria-label={fullscreen ? t('退出全屏') : t('进入全屏')} onClick={() => void toggleFullscreen()}>{fullscreen ? <Minimize size={21} /> : <Maximize size={21} />}</button></div>
    </header>
    <main className="game-layout">
      <aside className="sidebar">
        <div className="intro"><h1>{t('把视野')}<br />{t('交给天空。')}</h1><p>{t(selectedMap.description)}</p></div>
        <section className={`course-settings${flightSettingsExpanded ? '' : ' flight-settings-collapsed'}`} aria-label={t('飞行设置')}>
          <button ref={flightSettingsTrigger} className="flight-settings-toggle" type="button"
            aria-expanded={flightSettingsExpanded} aria-controls="flight-settings-panel" aria-describedby="flight-settings-summary"
            aria-label={t(flightSettingsExpanded ? '收起飞行设置' : '展开飞行设置')}
            onClick={() => setFlightSettingsExpanded(current => !current)}>
            <span><strong>{t('飞行菜单')}</strong><small id="flight-settings-summary">{t(MAP_SHORT_LABELS[mapId])} · {t(flightMode === 'assisted' ? '辅助' : '运动')}</small></span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
          <div ref={flightSettingsPanel} id="flight-settings-panel" className="flight-settings-panel">
          <h2><span>{selectedMap.number} /</span> {t(selectedMap.name)}</h2>
          <div className="course-meta"><span>{t('{count} 检查点', { count: selectedMap.checkpoints.length })}</span><i /><span>{t(selectedMap.areaLabel)}</span><i /><span>{t(selectedMap.themeLabel)}</span></div>
          <div className="map-selector">
            <div className="segment-control map-options" role="group" aria-label={t('选择飞行地图')} aria-describedby="map-switch-help">{MAPS.map(map => <button key={map.id} type="button" disabled={!loaded || !graphicsReady} aria-label={t('切换到{name}', { name: t(map.name) })} aria-pressed={mapId === map.id} className={mapId === map.id ? 'active' : ''} title={t('{name} · 切换地图会返回起点', { name: t(map.name) })} onClick={() => changeMap(map.id)}>{t(MAP_SHORT_LABELS[map.id])}</button>)}</div>
            <p id="map-switch-help" className="map-switch-help">{loaded ? t('{count} 张地图已就绪 · 切换会返回起点', { count: MAPS.length }) : t('首次进入将准备全部 {count} 张地图', { count: MAPS.length })}</p>
          </div>
          <div className="segment-control" role="group" aria-label={t('游戏模式')}><button disabled={settingsLocked} aria-pressed={mode === 'race'} className={mode === 'race' ? 'active' : ''} onClick={() => changeMode('race')}>{t('计时挑战')}</button><button disabled={settingsLocked} aria-pressed={mode === 'free'} className={mode === 'free' ? 'active' : ''} onClick={() => changeMode('free')}>{t('自由飞行')}</button></div>
          <h3 className="setting-label">{t('飞行模式')}</h3>
          <div className="segment-control" role="group" aria-label={t('飞行模式')}><button disabled={settingsLocked} aria-pressed={flightMode === 'assisted'} className={flightMode === 'assisted' ? 'active' : ''} onClick={() => { setFlightMode('assisted'); engine.current?.reset(); }}>{t('辅助')}</button><button disabled={settingsLocked} aria-pressed={flightMode === 'sport'} className={flightMode === 'sport' ? 'active' : ''} onClick={() => { setFlightMode('sport'); engine.current?.reset(); }}>{t('运动')}</button></div>
          </div>
          <div className="flight-actions">
          <button className="primary-button launch-button" onClick={action} disabled={!loaded || !graphicsReady}>{status === 'flying' ? t('暂停飞行') : status === 'paused' ? t('继续飞行') : status === 'finished' ? t('再飞一次') : t('开始飞行')}{status === 'flying' ? <Pause size={19} /> : <ArrowRight size={21} />}</button>
          {status === 'ready' ? <p className="launch-note">{t('无需下载，即刻起飞')}</p> : <button className="text-button reset-button" disabled={!graphicsReady} onClick={() => engine.current?.reset()} aria-label={t('返回起点')} title={t('返回起点')}><RotateCcw size={13} /><span className="reset-button-label">{t('返回起点')}</span></button>}
          {personalBest ? <div className="personal-best" title={t('{map} · {drone} · {mode}模式', { map: t(selectedMap.name), drone: t(selectedDrone.name), mode: t(flightMode === 'assisted' ? '辅助' : '运动') })}><Trophy size={14} /><span>{t('本图 · 同风况最佳')}</span><strong>{formatTime(personalBest)}</strong></div> : null}
          </div>
        </section>
        <CompactControls />
      </aside>
      <section className={`flight-region status-${status}`} aria-label={t('{name}无人机飞行场', { name: t(selectedMap.name) })}>
        <div className="flight-stage">
        <div className="viewport" data-testid="viewport">
          <div className="canvas-host" ref={host} />
          <div className="scene-heading"><span className="scene-number">{selectedMap.number}</span><div><strong>{t(selectedMap.name)}</strong><small>{selectedMap.englishName}</small></div></div>
          <button className="fpv-mark view-toggle" aria-label={t('切换到{name}', { name: t(cameraLabels[nextCamera]) })} title={t('按 V 切换追尾、俯视瞄准、第一视角')} onClick={() => engine.current?.cycleCameraMode()}><Camera size={15} /><span>{t(cameraLabels[cameraMode])}</span><span className="view-key">V</span></button>
          <div className={`crosshair ${cameraMode === 'chase' ? 'chase-crosshair' : ''}${telemetry.weapons.kind === 'machine-gun' ? ' gun-crosshair' : ''}`} aria-hidden="true" />
          {status === 'flying' && mode === 'race' ? <div className="target-indicator"><span className="target-dot" />{t('下一检查点 {number}', { number: String(telemetry.checkpoint + 1).padStart(2, '0') })}<span className="target-distance">{distance} m</span></div> : null}
          {!loaded && !error && graphics === 'ready' ? <div className="scene-loading" role="status" aria-live="polite"><Wind size={28} /><span>{t('正在准备全部地图 · {ready} / {total}', { ready: mapProgress.ready.length, total: mapProgress.total })}</span><progress aria-label={t('地图准备进度')} value={mapProgress.ready.length} max={mapProgress.total} /><small className="map-load-details">{MAPS.map(map => `${t(map.name)} ${mapProgress.ready.includes(map.id) ? '✓' : mapProgress.current === map.id ? t('加载中') : t('待加载')}`).join(' · ')}</small></div> : null}
          {error ? <div className="state-overlay" role="alert"><div className="state-panel"><h2>{t('画面暂不可用')}</h2><p>{translateNotice(locale, error)}</p><button className="primary-button" onClick={() => location.reload()}>{t('重新加载')}</button></div></div> : null}
          {!error && (graphics === 'lost' || graphics === 'restoring') ? <div className="state-overlay" role="status" aria-live="polite"><div className="state-panel"><h2>{t(graphics === 'lost' ? '画面连接中断' : '正在恢复画面')}</h2><p>{t('飞行进度已保留，恢复后可手动继续。')}</p><button className="primary-button" onClick={() => location.reload()}>{t('重新加载并返回起点')}</button></div></div> : null}
          {status === 'paused' && graphicsReady ? <div className="state-overlay"><div className="state-panel pause-panel"><Pause className="state-icon" size={30} /><h2>{t('让风等你一下。')}</h2><p>{t('飞行已暂停，按 P 或点击下方继续。')}</p><PracticeSummary telemetry={telemetry} total={selectedMap.targets.length} /><button className="primary-button" onClick={action}><Play size={17} />{t('继续飞行')}</button><button className="text-button" onClick={() => engine.current?.reset()}>{t('返回起点')}</button></div></div> : null}
          {status === 'finished' && graphicsReady ? <div className="state-overlay"><div className="state-panel finish-panel"><Trophy className="state-icon" size={32} /><h2>{t('漂亮的一次飞行。')}</h2><p>{t('{count} 个检查点全部完成', { count: selectedMap.checkpoints.length })}</p><strong className="finish-time">{formatTime(telemetry.elapsed)}</strong><div className="finish-best">{!telemetry.recordEligible ? t('本轮调整过风况，不计入个人最佳') : finishedRecordKey === bestTimeKey(droneId, flightMode, windSettings, mapId) ? t('本图同风况最佳 · {time}', { time: formatTime(personalBest ?? telemetry.elapsed) }) : t('本轮已完成 · 新风况用于下次起飞')}</div><PracticeSummary telemetry={telemetry} total={selectedMap.targets.length} /><button className="primary-button" onClick={startFlight}>{t('再飞一次')}<ArrowRight size={19} /></button><button className="text-button" onClick={() => { setMode('free'); if (engine.current) { engine.current.mode = 'free'; startFlight(); } }}>{t('在{name}自由探索', { name: t(selectedMap.name) })}</button></div></div> : null}
          <div className={`flight-notice ${notice ? 'visible' : ''}`} role="status">{translateNotice(locale, notice)}</div>
          {status === 'flying' && <PracticeChain telemetry={telemetry} total={selectedMap.targets.length} />}
          <WindPanel wind={telemetry.wind} airSpeed={telemetry.airSpeed} onOpen={openWeather} />
          {/* Release held gesture origins when the panel changes the viewport size. */}
          {status === 'flying' ? <TouchControls key={flightSettingsExpanded ? 'flight-expanded' : 'flight-collapsed'} settings={touchSettings} onAxis={(axis, value) => engine.current?.setTouch(axis, value)} /> : null}
          {status === 'flying' && telemetry.weapons.kind === 'machine-gun' ? <AimControls key={flightSettingsExpanded ? 'aim-expanded' : 'aim-collapsed'} onAim={(dx, dy) => engine.current?.aim(dx, dy)} /> : null}
          {status === 'flying' ? <button className="mobile-pause icon-button" aria-label={t('暂停飞行')} onClick={() => engine.current?.pause()}><Pause size={19} /></button> : null}
        </div>
        <div className="flight-hud">
          <WeaponPanel state={telemetry.weapons} total={selectedMap.targets.length} status={status} onDrop={() => engine.current?.dropBomb()} onFireChange={held => engine.current?.setFiring(held)} />
          <Minimap key={mapId} mapId={mapId} telemetry={telemetry} mode={mode} />
        </div>
        </div>
        <TelemetryBar telemetry={telemetry} mode={mode} />
      </section>
    </main>
    {weatherOpen ? <WindSettingsDialog settings={windSettings} activeFlight={settingsLocked} onApply={applyWind} onClose={() => setWeatherOpen(false)} /> : null}
    {guide ? <ControlsGuide onClose={() => setGuide(false)} /> : null}
    {hangar ? <DroneHangar droneId={droneId} flightMode={flightMode} status={status} available={loaded && graphicsReady} onApply={applyDrone} onClose={() => setHangar(false)} /> : null}
    {preferencesOpen ? <PreferencesDialog inFlight={status !== 'ready'} value={{ qualityPreset, touch: touchSettings, sound }} storageAvailable={storageAvailable}
      onApply={applyPreferences} onReset={resetPreferences} onClose={() => setPreferencesOpen(false)}
      onOpenGuide={() => { preferencesTrigger.current?.focus({ preventScroll: true }); setPreferencesOpen(false); setGuide(true); }} /> : null}
  </div>;
}
