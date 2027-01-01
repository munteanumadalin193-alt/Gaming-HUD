(function () {
  'use strict';
  const phone = cls('UIDevice').currentDevice();
  const colors = cls('UIColor');
  const clock = cls('NSProcessInfo').processInfo();
  let panel, label, link, counts, options, last, previous;
  let registered = false, active = false, batteryOwner = false, tried = false, layoutKey = '';
  const clamp = (n,a,b) => Math.max(a,Math.min(n,b));
  function number(k,d,a,b) {
    const v = pref(k);
    return v == null || !isFinite(+v) ? d : clamp(+v,a,b);
  }
  function settings() {
    let hex = String(pref('color') || '').trim().replace(/^#/,'');
    if (!/^[0-9a-f]{6}$/i.test(hex)) hex = '00BFFF';
    const rgb = parseInt(hex,16);
    return {
      tint: colors.colorWithRed_green_blue_alpha_((rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255,1),
      alpha: number('opacity',80,0,100)/100,
      size: number('size',13,10,18),
      offset: number('offset',6,0,180),
      position: pref('position') || 'Centre',
      seconds: !!pref('seconds'), fps: number('fps',1,0,1) === 1
    };
  }
  function scene() {
    const app = cls('UIApplication').sharedApplication();
    const key = app.keyWindow();
    if (key && key.windowScene()) return key.windowScene();
    const all = app.connectedScenes().allObjects();
    return all.find(s => s.isKindOfClass_(cls('UIWindowScene')) && s.activationState() === 0);
  }
  function mount() {
    const host = panel ? panel.windowScene() : scene();
    if (!host) return;
    const w = panel || cls('UIWindow').alloc().initWithWindowScene_(host);
    if (!w) return;
    w.setUserInteractionEnabled_(false);
    w.setBackgroundColor_(colors.clearColor());
    w.setWindowLevel_(2001);
    const controller = cls('UIViewController').new();
    w.setRootViewController_(controller);
    const root = controller.view();
    root.setUserInteractionEnabled_(false);
    root.setBackgroundColor_(colors.clearColor());
    const pill = cls('UILabel').new();
    pill.setUserInteractionEnabled_(false);
    pill.setTextAlignment_(1);
    pill.setClipsToBounds_(true);
    pill.setAdjustsFontSizeToFitWidth_(true);
    pill.setMinimumScaleFactor_(0.7);
    root.addSubview_(pill);
    if (!panel) whenGone(w,'setHidden:',1);
    panel = w;
    label = pill;
    style();
    panel.setHidden_(false);
  }
  function style() {
    layoutKey = '';
    if (!label) return;
    const fonts = cls('UIFont');
    label.setFont_(fonts.fontWithName_size_('AvenirNext-Bold',options.size) ||
      fonts.boldSystemFontOfSize_(options.size));
    label.setTextColor_(options.tint);
    label.setBackgroundColor_(colors.colorWithWhite_alpha_(0.025,options.alpha));
  }
  function layout() {
    const b = panel.bounds(), i = panel.safeAreaInsets();
    const key = b.join(',') + '/' + i.join(',');
    if (layoutKey === key) return;
    const width = b[2]-i[1]-i[3]-16;
    if (width <= 0 || b[3] <= 0) return;
    const h = options.size+16;
    const w = Math.min(width,Math.ceil(options.size*
      ((options.fps ? 17 : 9)+(options.seconds ? 2 : 0)))+20);
    const align = options.position === 'Left' ? 0 : options.position === 'Right' ? 1 : 0.5;
    const x = i[1]+8+Math.round((width-w)*align);
    const y = Math.max(i[0],Math.min(i[0]+options.offset,b[3]-i[2]-h));
    label.setFrame_([x,y,w,h]);
    label.layer().setCornerRadius_(h/2);
    layoutKey = key;
  }
  // The native target counts callbacks without a per-frame JS hook.
  // Use a single link per script lifetime and pause it while disabled.
  function sampling(enabled) {
    last = null;
    if (enabled && !link && !tried) {
      tried = true;
      let candidate;
      try {
        counts = cls('NSCountedSet').new();
        candidate = cls('CADisplayLink').displayLinkWithTarget_selector_(counts,'addObject:');
        if (!candidate) throw Error('No display link');
        candidate.setPaused_(true);
        whenGone(candidate,'invalidate',0);
        candidate.addToRunLoop_forMode_(cls('NSRunLoop').mainRunLoop(),'kCFRunLoopCommonModes');
        link = candidate;
      } catch (e) {
        if (candidate) candidate.invalidate();
        counts = null;
        log('Gaming HUD display counter unavailable',String(e));
      }
    }
    if (link) {
      link.setPaused_(!enabled);
      if (!enabled) counts.removeAllObjects();
    }
  }
  function rate() {
    if (!link) return '—';
    const n = counts.countForObject_(link);
    const t = clock.systemUptime();
    const old = last;
    last = {n:n,t:t};
    if (!old || t-old.t > 3 || t-old.t < 0.25 || n <= old.n) return '—';
    return String(Math.round((n-old.n)/(t-old.t)));
  }
  const pad = x => ('0'+x).slice(-2);
  function update() {
    if (!active) return;
    if (!label) mount();
    if (!label) return;
    layout();
    const d = new Date();
    const time = pad(d.getHours())+':'+pad(d.getMinutes())+
      (options.seconds ? ':'+pad(d.getSeconds()) : '');
    const level = phone.batteryLevel(), state = phone.batteryState();
    const power = state === 2 ? '⚡︎' : state === 3 ? '✓ ' : '';
    const battery = power+(level != null && level >= 0 && level <= 1 ?
      Math.round(level*100)+'%' : '—%');
    const line = (options.fps ? rate()+' UI FPS   ·   ' : '')+battery+'   ·   '+time;
    if (previous !== line) label.setText_(line);
    previous = line;
  }
  function toggle(on) {
    if (active === !!on) return;
    active = !!on;
    if (!active) {
      sampling(false);
      if (panel) panel.setHidden_(true);
      if (label) label.removeFromSuperview();
      if (panel) panel.setRootViewController_(null);
      label = previous = null;
      if (batteryOwner) phone.setBatteryMonitoringEnabled_(false);
      batteryOwner = false;
      return;
    }
    options = settings();
    batteryOwner = !phone.isBatteryMonitoringEnabled();
    if (batteryOwner) {
      phone.setBatteryMonitoringEnabled_(true);
      if (!registered) whenGone(phone,'setBatteryMonitoringEnabled:',0);
      registered = true;
    }
    sampling(options.fps);
    update();
  }
  onPrefs(function () {
    if (!active) return;
    const before = options.fps;
    options = settings();
    if (before !== options.fps) sampling(options.fps);
    else last = null;
    style();
    update();
  });
  onSwitch(toggle);
  // jinsb retains timers and suppresses their callbacks while switched off.
  every(1,update);
  toggle(true);
})();
