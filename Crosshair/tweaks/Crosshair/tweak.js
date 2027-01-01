(function () {
  'use strict';
  const C = cls('UIColor'), V = cls('UIView');
  let win, marker, enabled = false, parts = [], retry = false;
  let prefix='', generation=0, offsetX=0, offsetY=0;
  function get(k) {return pref(prefix+k);}
  function read(k, fallback, min, max) {
    const x = get(k);
    return x == null || !isFinite(+x) ? fallback : Math.max(min,Math.min(max,+x));
  }
  function view(parent) {
    const v = V.new();
    v.setUserInteractionEnabled_(false);
    v.setBackgroundColor_(C.clearColor());
    parent.addSubview_(v);
    return v;
  }
  let photo = null, cached = '', loaded = false;
  function imageMode(mode) {
    if (mode !== 'Image') {
      if (photo) photo.setHidden_(true);
      return false;
    }
    const data = String(get('png') || '').replace(/\s+/g,'').replace(/^data:image\/png;base64,/i,'');
    if (!photo) {
      photo=cls('UIImageView').new();
      photo.setContentMode_(1);
      photo.setUserInteractionEnabled_(false);
      photo.setBackgroundColor_(C.clearColor());
      marker.addSubview_(photo);
    }
    if (cached !== data) {
      cached=data;
      loaded=false;
      photo.setImage_(null);
      // Only accept small, canonical PNGs. Inspect IHDR dimensions before decoding.
      const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      function byte(i) {
        const j=Math.floor(i*8/6);
        return ((alphabet.indexOf(data[j])<<6 | alphabet.indexOf(data[j+1])) >> (4-(i%3)*2)) & 255;
      }
      function u32(i) {return ((byte(i)*256+byte(i+1))*256+byte(i+2))*256+byte(i+3);}
      try {
        if (data.length>=60 && data.length<=65536 && data.length%4===0 &&
            /^iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]*={0,2}$/.test(data) &&
            u32(16)>0 && u32(16)<=256 && u32(20)>0 && u32(20)<=256) {
          const bytes=cls('NSData').alloc().initWithBase64EncodedString_options_(data,0);
          const image=bytes && cls('UIImage').imageWithData_(bytes);
          if (image) {photo.setImage_(image);loaded=true;}
        }
      } catch (e) { log('Crosshair Tweak image decoding unavailable'); }
      if (!loaded) log('Crosshair Tweak: paste a new PNG code from Import.html');
    }
    const size=read('side',32,8,96);
    photo.setFrame_([48-size/2,48-size/2,size,size]);
    photo.setHidden_(!loaded);
    return loaded;
  }
  function position() {
    const b=win.bounds();
    if (!b || b[2]<96 || b[3]<96) return;
    const x=Math.min(b[2]-48,Math.max(48,b[2]/2+offsetX));
    const y=Math.min(b[3]-48,Math.max(48,b[3]/2+offsetY));
    marker.setCenter_([x,y]);
  }
  const animKey='crosshair.motion';
  function effects(custom,tint) {
    const epoch=++generation;
    const layer=marker.layer();
    layer.removeAnimationForKey_(animKey);
    const rgb=!!read('rgb',0,0,1);
    const glow=read('glow',0,0,14) || (custom && rgb ? 5 : 0);
    const period=read('period',4,1,12);
    const motion=get('motion');
    layer.setShadowOpacity_(0);
    layer.setShadowOffset_([0,0]);
    layer.setShadowRadius_(glow);
    if (glow) {
      layer.setShadowColor_(tint.CGColor());
      layer.setShadowOpacity_(0.92);
    }
    if (['Pulse','Spin','Breathe'].includes(motion)) {
      const spin=motion==='Spin', fade=motion==='Breathe';
      const key=spin?'transform.rotation.z':fade?'opacity':'transform.scale';
      const anim=cls('CABasicAnimation').animationWithKeyPath_(key);
      if (anim) {
        const alpha=read('alpha',95,15,100)/100;
        anim.setFromValue_(spin?0:fade?alpha:1);
        anim.setToValue_(spin?Math.PI*2:fade?alpha*0.38:1.23);
        anim.setDuration_(spin?period:period/2);
        anim.setAutoreverses_(!spin);
        anim.setRepeatCount_(1e9);
        layer.addAnimation_forKey_(anim,animKey);
      }
    }
    // Single chain per active configuration. Old callbacks return without rescheduling.
    const start=Date.now();
    let check=0;
    function tick() {
      if (!enabled || generation!==epoch || !marker) return;
      const now=Date.now();
      if (now>=check) {position(); check=now+750;}
      if (rgb) {
        const hue=(((now-start)/1000/period)%1+1)%1;
        const c=C.colorWithHue_saturation_brightness_alpha_(hue,0.88,1,1);
        if (!custom) for(let i=5;i<10;i++) parts[i].setBackgroundColor_(c);
        if (glow) layer.setShadowColor_(c.CGColor());
      }
      if (rgb || offsetX || offsetY) after(rgb?0.10:0.8,tick);
    }
    tick();
  }
  function draw() {
    if (!enabled || !marker) return;
    const slot=pref('slot');
    prefix=slot==='B'?'b_':slot==='C'?'c_':'';
    offsetX=read('x',0,-160,160);
    offsetY=read('y',0,-160,160);
    let hex = String(get('color') || '').trim().replace(/^#/,'');
    if (!/^[a-f0-9]{6}$/i.test(hex)) hex = '00BFFF';
    const rgb = parseInt(hex,16);
    const tint = C.colorWithRed_green_blue_alpha_((rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255,1);
    const edge = C.colorWithWhite_alpha_(0,0.85);
    const l = read('length',7,2,24), t = read('weight',2,1,6);
    const g = read('gap',4,0,16), d = read('dot',3,1,12);
    const mode = get('shape') || 'Cross + dot';
    const custom=imageMode(mode);
    const outline = read('outline',1,0,1);
    marker.setAlpha_(read('alpha',95,15,100)/100);
    const boxes = [[-g-l,-t/2,l,t],[g,-t/2,l,t],[-t/2,-g-l,t,l],[-t/2,g,t,l],[-d/2,-d/2,d,d]];
    // Draw all five outlines behind all five foreground shapes.
    parts.forEach((p,i) => {
      const j=i%5, pad=i<5?1:0, b=boxes[j];
      p.setHidden_(!!(custom || (pad && !outline) || (j===4 ? mode==='Cross' : mode==='Dot')));
      p.setFrame_([48+b[0]-pad,48+b[1]-pad,b[2]+2*pad,b[3]+2*pad]);
      p.setBackgroundColor_(pad?edge:tint);
      p.layer().setCornerRadius_(j===4?d/2+pad:0);
    });
    effects(custom,tint);
  }
  function mount() {
    if (!enabled || marker) return;
    if (!win) {
      const app=cls('UIApplication').sharedApplication();
      const key=app.keyWindow();
      const scene=(key && key.windowScene()) || app.connectedScenes().allObjects().find(
        s=>s.isKindOfClass_(cls('UIWindowScene')) && s.activationState()===0);
      if (!scene) {
        if (!retry) {
          retry=true;
          after(1,()=>{retry=false;mount();});
        }
        return;
      }
      win=cls('UIWindow').alloc().initWithWindowScene_(scene);
      if (!win) {log('Crosshair Tweak window unavailable');return;}
      win.setUserInteractionEnabled_(false);
      win.setBackgroundColor_(C.clearColor());
      win.setWindowLevel_(2001);
      whenGone(win,'setHidden:',1);
    }
    const controller=cls('UIViewController').new();
    win.setRootViewController_(controller);
    const root=controller.view();
    root.setUserInteractionEnabled_(false);
    root.setBackgroundColor_(C.clearColor());
    const b=win.bounds();
    root.setFrame_([0,0,b[2],b[3]]);
    marker=view(root);
    marker.setFrame_([b[2]/2-48,b[3]/2-48,96,96]);
    // Flexible left, right, top and bottom margins keep the centre on rotation.
    marker.setAutoresizingMask_(1|4|8|32);
    for (let i=0;i<10;i++) parts.push(view(marker));
    draw();
    win.setHidden_(false);
  }
  function toggle(on) {
    enabled=!!on;
    if (enabled) {mount();return;}
    retry=false;
    if (win) win.setHidden_(true);
    generation++;
    if (marker) {marker.layer().removeAnimationForKey_(animKey);marker.removeFromSuperview();}
    if (photo) photo.setImage_(null);
    photo=null;
    cached='';
    loaded=false;
    parts=[];
    marker=null;
    if (win) win.setRootViewController_(null);
  }
  onSwitch(toggle);
  onPrefs(draw);
  toggle(true);
})();
