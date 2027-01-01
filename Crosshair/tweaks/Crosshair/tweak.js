(function(){'use strict';
// Shared geometry: x and y are offsets from centre, angle is in degrees.
const styles=['Cross + dot','Cross','Dot','X','X + dot','T','Inverted T','Chevron','Twin chevrons','Diamond','Diamond + dot','Box','Box + dot','Corners','Corners + dot','Triangle','Star','Twin bars','Four dots','Burst'];
function geometry(o) {
  const out=[], t=o.weight,g=o.gap,l=o.length,d=o.dot,r=Math.max(3,g+l/2);
  function bar(x,y,w,h,a=0,round=false){out.push({x,y,w,h,a,round});}
  function dot(x=0,y=0){bar(x,y,d,d,0,true);}
  function rays(n,angle=0,skip=-1){
    for(let i=0;i<n;i++)if(i!==skip){
      const a=angle+i*360/n,b=a*Math.PI/180;
      bar(Math.cos(b)*(g+l/2),Math.sin(b)*(g+l/2),l,t,a);
    }
  }
  function polygon(n,start){
    const dist=r*Math.cos(Math.PI/n),length=2*r*Math.sin(Math.PI/n)+t/2;
    for(let i=0;i<n;i++){
      const a=start+180/n+i*360/n,b=a*Math.PI/180;
      bar(Math.cos(b)*dist,Math.sin(b)*dist,length,t,a+90);
    }
  }
  function chevron(y){for(const s of [-1,1])bar(s*(l+g)*.35,y,l+g+t/2,t,45*s);}
  switch(o.shape){
    case 'Dot':dot();break;
    case 'X':case 'X + dot':rays(4,45);break;
    case 'T':rays(4,0,3);break;
    case 'Inverted T':rays(4,0,1);break;
    case 'Chevron':chevron(0);break;
    case 'Twin chevrons':chevron(-r*.55);chevron(r*.55);break;
    case 'Diamond':case 'Diamond + dot':polygon(4,0);break;
    case 'Box':case 'Box + dot':polygon(4,45);break;
    case 'Corners':case 'Corners + dot':
      for(const x of [-1,1])for(const y of [-1,1]){
        bar(x*(g+l/2),y*(g+l),l+t,t);
        bar(x*(g+l),y*(g+l/2),t,l+t);
      }break;
    case 'Triangle':polygon(3,-90);break;
    case 'Star':rays(5,-90);break;
    case 'Twin bars':rays(2);break;
    case 'Four dots':dot(r,0);dot(-r,0);dot(0,r);dot(0,-r);break;
    case 'Burst':rays(8);break;
    default:rays(4);
  }
  if(o.shape.endsWith(' + dot'))dot();
  return out;
}
const C=cls('UIColor'), V=cls('UIView'), clear=C.clearColor();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const limits={length:[7,2,24],weight:[2,1,6],gap:[4,0,16],dot:[3,1,12],side:[32,8,96],alpha:[95,15,100],glow:[0,0,14],x:[0,-160,160],y:[0,-160,160],period:[4,1,12]};
const motions=['Still','Pulse','Spin','Breathe'];
function hex(v,f){const s=String(v||'').trim().replace(/^#/,'');return /^[a-f0-9]{6}$/i.test(s)?s:f;}
function norm(v){
  const o={};
  for(const k of Object.keys(limits)){
    const [f,a,b]=limits[k];o[k]=clamp(v[k]!=null&&isFinite(+v[k])?Math.round(+v[k]):f,a,b);
  }
  for(const k of ['outline','rgb','gradient'])o[k]=v[k]===true||+v[k]===1;
  o.color=hex(v.color,'00BFFF');o.second=hex(v.second,'FF56B9');
  o.shape=styles.includes(v.shape)||v.shape==='Image'?v.shape:styles[0];
  o.motion=motions.includes(v.motion)?v.motion:'Still';
  o.png=typeof v.png==='string'&&v.png.length<=66000?v.png.trim():'';
  return o;
}
function decodePreset(s){
  if(typeof s!=='string'||s.length>68000||!s.trim().startsWith('CH3:'))return null;
  try{
    const v=JSON.parse(s.trim().slice(4));
    if(v&&typeof v.shape==='string'&&(styles.includes(v.shape)||v.shape==='Image'))return norm(v);
  }catch(e){}
  return null;
}
function encodePreset(o){const v=norm(o);if(v.shape!=='Image')delete v.png;return 'CH3:'+JSON.stringify(v);}
function loadSlot(i){
  const prefix=['','b_','c_'][i],get=k=>pref(prefix+k);
  const shared=decodePreset(get('share'));
  if(shared)return shared;
  const raw={};for(const k of Object.keys(norm({})))raw[k]=get(k);
  return norm(raw);
}
function colour(h){const n=parseInt(h,16);return C.colorWithRed_green_blue_alpha_((n>>16)/255,((n>>8)&255)/255,(n&255)/255,1);}
let enabled=false,win,root,marker,photo,parts=[],slot=0,slots=[],o,life=0,lastSize='',lastCheck=0,shown=false,adaptive=false,restricted=false,allowed=[],panelEnabled=false;
let lastImage='',frames=[],delay=0,editing=false,menu,menuRoot,bar,opts,tools,drag,dragOrigin=null,dragBase,summary,notice='',noticeUntil=0;
function windowFor(scene,level){
  const w=cls('UIWindow').alloc().initWithWindowScene_(scene);
  w.setHidden_(true);w.setUserInteractionEnabled_(false);w.setBackgroundColor_(clear);
  w.setWindowLevel_(level);whenGone(w,'setHidden:',1);return w;
}
function attach(w){
  const vc=cls('UIViewController').new();w.setRootViewController_(vc);
  const r=vc.view();r.setBackgroundColor_(clear);r.setFrame_(w.bounds());return r;
}
function view(parent,kind='UIView'){
  const v=cls(kind).new();v.setUserInteractionEnabled_(false);v.setBackgroundColor_(clear);parent.addSubview_(v);return v;
}
function pngImage(data){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function byte(i){const j=Math.floor(i*8/6);return ((alphabet.indexOf(data[j])<<6|alphabet.indexOf(data[j+1]))>>(4-i%3*2))&255;}
  function u32(i){return ((byte(i)*256+byte(i+1))*256+byte(i+2))*256+byte(i+3);}
  if(data.length<60||data.length>65536||data.length%4||!/^iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]*={0,2}$/.test(data)||!u32(16)||u32(16)>256||!u32(20)||u32(20)>256)return null;
  const bytes=cls('NSData').alloc().initWithBase64EncodedString_options_(data,0);
  return bytes&&cls('UIImage').imageWithData_(bytes);
}
function updateImage(){
  const data=o.shape==='Image'?o.png.replace(/\s+/g,'').replace(/^data:image\/png;base64,/i,''):'';
  if(lastImage!==data){
    lastImage=data;frames=[];photo.stopAnimating();photo.setAnimationImages_(null);photo.setImage_(null);
    if(data&&data.length<=65536)try{
      const a=data.startsWith('GIF3:')?data.split(':'):['PNG','0',data];
      delay=clamp(Number(a[1])||100,60,1000);
      if(a.length>=3&&a.length<=27){
        const list=a.slice(2).map(pngImage);
        if(list.every(Boolean))frames=list;
      }
    }catch(e){log('Image could not be decoded');}
    if(frames.length)photo.setImage_(frames[0]);
    if(frames.length>1){photo.setAnimationImages_(frames);photo.setAnimationDuration_(frames.length*delay/1000);photo.setAnimationRepeatCount_(0);}
  }
  photo.setHidden_(!frames.length);
  photo.setFrame_([48-o.side/2,48-o.side/2,o.side,o.side]);
  if(frames.length>1&&shown)photo.startAnimating();
}
function opacity(){
  let factor=1;
  if(adaptive)try{
    const b=cls('UIScreen').mainScreen().brightness();
    if(b!=null&&isFinite(b))factor=0.5+0.5*clamp(b,0,1);
  }catch(e){}
  marker.setAlpha_(o.alpha/100*factor);
}
function position(){
  const b=win.bounds();
  if(!b||Math.min(b[2],b[3])<96)return;
  marker.setCenter_([clamp(b[2]/2+o.x,48,b[2]-48),clamp(b[3]/2+o.y,48,b[3]-48)]);
  if(menu&&menuRoot)layoutMenu(b);
}
function paint(){
  const hue=Date.now()%(1000*o.period)/(1000*o.period);
  const a=o.rgb?C.colorWithHue_saturation_brightness_alpha_(hue,.88,1,1):colour(o.color);
  const b=o.rgb?C.colorWithHue_saturation_brightness_alpha_((hue+.28)%1,.88,1,1):colour(o.second);
  if(o.glow||o.rgb&&frames.length)marker.layer().setShadowColor_(a.CGColor());
  for(const item of parts){
    if(item.gradient)item.gradient.setColors_([a.CGColor(),b.CGColor()]);
    else if(item.front)item.front.setBackgroundColor_(a);
  }
}
function shapePart(b,pad){
  const v=view(marker), w=b.w+2*pad,h=b.h+2*pad, angle=b.a*Math.PI/180;
  v.setFrame_([48+b.x-w/2,48+b.y-h/2,w,h]);
  if(angle)v.setTransform_([Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),0,0]);
  if(b.round)v.layer().setCornerRadius_(w/2);
  if(pad)v.setBackgroundColor_(C.colorWithWhite_alpha_(0,.85));
  const item={view:v,front:pad?null:v};parts.push(item);
  if(!pad&&o.gradient){
    const G=cls('CAGradientLayer'),grad=G&&G.layer();
    if(grad){
      grad.setFrame_([0,0,w,h]);grad.setStartPoint_([0,0]);grad.setEndPoint_([1,1]);
      if(b.round)grad.setCornerRadius_(w/2);
      v.layer().addSublayer_(grad);item.gradient=grad;
    }
  }
}
function render(){
  if(!marker)return;
  o=slots[slot];
  for(const item of parts)item.view.removeFromSuperview();
  parts=[];updateImage();
  if(!frames.length){
    const boxes=geometry(o.shape==='Image'?{...o,shape:styles[0]}:o);
    if(o.outline)for(const b of boxes)shapePart(b,1);
    for(const b of boxes)shapePart(b,0);
  }
  const l=marker.layer(),radius=o.glow||(o.rgb&&frames.length?5:0);
  l.setShadowOffset_([0,0]);l.setShadowRadius_(radius);l.setShadowOpacity_(radius ? .9 : 0);
  l.removeAnimationForKey_('motion');
  if(o.motion!=='Still'){
    const spin=o.motion==='Spin',fade=o.motion==='Breathe';
    const a=cls('CABasicAnimation').animationWithKeyPath_(spin?'transform.rotation.z':fade?'opacity':'transform.scale');
    if(a){
      a.setFromValue_(spin?0:1);a.setToValue_(spin?Math.PI*2:fade ? .36 : 1.2);
      a.setDuration_(spin?o.period:o.period/2);a.setAutoreverses_(!spin);a.setRepeatCount_(1e9);
      l.addAnimation_forKey_(a,'motion');
    }
  }
  opacity();position();paint();syncMenu();
}
// Only this small, separate window receives touches. The marker window never does.
function layoutMenu(b){
  const safe=win.safeAreaInsets()||[0,0,0,0];
  const width=editing?Math.min(298,b[2]-safe[1]-safe[3]-16):164;
  const height=editing?174:38;
  const x=8+safe[1],y=Math.max(safe[0]+4,b[3]-height-safe[2]-8);
  const key=[x,y,width,height].join(',');
  if(key===lastSize)return;
  lastSize=key;
  menu.setFrame_([x,y,width,height]);menuRoot.setFrame_([0,0,width,height]);
  bar.setFrame_([2,2,width-4,34]);
  opts.setFrame_([4,38,width-8,34]);tools.setFrame_([4,74,width-8,34]);
  drag.setFrame_([6,111,width-12,58]);
  summary.setFrame_([500,500,width-12,58]);
}
function segment(items){
  const s=cls('UISegmentedControl').alloc().initWithItems_(items);
  s.setSelectedSegmentIndex_(-1);
  menuRoot.addSubview_(s);return s;
}
function syncMenu(){
  if(!menuRoot)return;
  bar.setSelectedSegmentIndex_(slot);
  bar.setTitle_forSegmentAtIndex_(editing?'Lock':'Edit',3);
  for(const v of [opts,tools,drag])v.setHidden_(!editing);
  const info=Date.now()<noticeUntil?notice:o.shape+'   ·   '+o.x+', '+o.y+'\nDrag here to move';
  summary.setText_(info);
}
function closeEditor(){
  editing=false;dragOrigin=null;noticeUntil=0;
  if(menuRoot){drag.setContentOffset_([500,500]);syncMenu();position();}
}
function showMenu(){
  if(!panelEnabled||!shown){if(menu)menu.setHidden_(true);return;}
  if(!menu)menu=windowFor(win.windowScene(),2002);
  if(!menu)return;
  if(!menuRoot){
    menu.setFrame_([8,80,164,38]);
    menuRoot=attach(menu);
    menuRoot.setBackgroundColor_(C.colorWithWhite_alpha_(.09,.96));
    menuRoot.layer().setCornerRadius_(12);menuRoot.setClipsToBounds_(true);
    menuRoot.setOverrideUserInterfaceStyle_(2);
    bar=segment(['A','B','C','Edit']);
    opts=segment(['‹ Style','Style ›','RGB','Motion']);
    tools=segment(['−','+','Centre','Copy']);
    drag=cls('UIScrollView').new();
    drag.setShowsVerticalScrollIndicator_(false);drag.setShowsHorizontalScrollIndicator_(false);
    drag.setContentInsetAdjustmentBehavior_(2);
    drag.setBounces_(false);drag.setContentSize_([1400,1400]);drag.setContentOffset_([500,500]);
    drag.setBackgroundColor_(C.colorWithWhite_alpha_(.2,1));drag.layer().setCornerRadius_(8);
    menuRoot.addSubview_(drag);
    summary=view(drag,'UILabel');
    summary.setTextColor_(C.whiteColor());summary.setFont_(cls('UIFont').boldSystemFontOfSize_(13));
    summary.setTextAlignment_(1);summary.setNumberOfLines_(2);
    lastSize='';syncMenu();position();
    summary.setFrame_([500,500,drag.bounds()[2],58]);
  }
  menu.setUserInteractionEnabled_(true);
  menu.setHidden_(false);
}
function tell(message){notice=message;noticeUntil=Date.now()+1600;syncMenu();}
function stepMenu(){
  const n=bar.selectedSegmentIndex();
  if(n===3){
    if(editing)closeEditor();
    else{editing=true;syncMenu();position();summary.setFrame_([500,500,drag.bounds()[2],58]);}
  }else if(n>=0&&n<3&&n!==slot){slot=n;dragOrigin=null;render();}
  if(!editing)return;
  let changed=false;
  const a=opts.selectedSegmentIndex(),b=tools.selectedSegmentIndex();
  if(a>=0){
    opts.setSelectedSegmentIndex_(-1);
    if(a<2){
      const list=o.png?styles.concat('Image'):styles;
      o.shape=list[(list.indexOf(o.shape)+(a?1:-1)+list.length)%list.length];
    }else if(a===2)o.rgb=!o.rgb;
    else o.motion=motions[(motions.indexOf(o.motion)+1)%motions.length];
    changed=true;
  }
  if(b>=0){
    tools.setSelectedSegmentIndex_(-1);
    if(b===3){
      try {
        const P=cls('UIPasteboard'),pb=P&&P.generalPasteboard();
        if(!pb)throw Error();
        pb.setString_(encodePreset(o));tell('Preset copied');
      }catch(e){tell('Copy unavailable');}
    }else{
      if(b===2)o.x=o.y=0;
      else for(const k of o.shape==='Image'?['side']:['length','dot','gap']){
        const [,lo,hi]=limits[k];o[k]=clamp(o[k]+(b?1:-1)*(k==='side'?2:1),lo,hi);
      }
      changed=true;
    }
  }
  if(changed){render();if(a===3)tell(o.motion);}
  const pos=drag.contentOffset();
  if(drag.isTracking()||drag.isDragging()){
    if(!dragOrigin){dragOrigin=[500,500];dragBase=[o.x,o.y];}
    o.x=clamp(Math.round(dragBase[0]+dragOrigin[0]-pos[0]),-160,160);
    o.y=clamp(Math.round(dragBase[1]+dragOrigin[1]-pos[1]),-160,160);
    summary.setFrame_([pos[0],pos[1],drag.bounds()[2],58]);
    position();syncMenu();
  }else if(dragOrigin||pos[0]!==500||pos[1]!==500){
    dragOrigin=null;drag.setContentOffset_([500,500]);summary.setFrame_([500,500,drag.bounds()[2],58]);
  }
  if(noticeUntil&&Date.now()>=noticeUntil){noticeUntil=0;syncMenu();}
}
function permitted(){
  if(!restricted)return true;
  try{
    const app=cls('UIApplication').sharedApplication();
    if(!app.respondsToSelector_('_accessibilityFrontMostApplication'))return false;
    const front=app.call('_accessibilityFrontMostApplication');
    if(!front||!front.respondsToSelector_('bundleIdentifier'))return false;
    const id=String(front.bundleIdentifier()||'').toLowerCase();
    return !!id&&allowed.includes(id);
  }catch(e){return false;}
}
function visibility(next=permitted()){
  if(!next&&editing)closeEditor();
  shown=next;win.setHidden_(!shown);
  if(frames.length>1){if(shown)photo.startAnimating();else photo.stopAnimating();}
  showMenu();
}
function loop(epoch){
  if(!enabled||life!==epoch||!marker)return;
  const now=Date.now();
  if(now>=lastCheck){
    lastCheck=now+600;
    if(restricted){const visible=permitted();if(visible!==shown)visibility(visible);}
    if(shown){position();if(adaptive)opacity();}
  }
  if(shown&&o.rgb)paint();
  if(shown&&panelEnabled&&menuRoot)stepMenu();
  after(!shown ? .6 : panelEnabled ? (editing ? .05 : .14) : o.rgb ? .12 : .7,()=>loop(epoch));
}
function preferences(){
  if(!enabled||!marker)return;
  slot=Math.max(0,['A','B','C'].indexOf(pref('slot')));
  slots=[0,1,2].map(loadSlot);
  adaptive=!!Number(pref('adaptive'));restricted=!!Number(pref('games'));
  allowed=String(pref('gameIDs')||'').toLowerCase().split(/[\s,]+/).filter(Boolean);
  panelEnabled=!!Number(pref('menu'));
  closeEditor();render();visibility();
}
function mount(epoch){
  if(!enabled||epoch!==life||marker)return;
  if(!win){
    const app=cls('UIApplication').sharedApplication(),k=app.keyWindow();
    const scene=(k&&k.windowScene())||app.connectedScenes().allObjects().find(
      s=>s.isKindOfClass_(cls('UIWindowScene'))&&s.activationState()===0);
    if(!scene){after(1,()=>mount(epoch));return;}
    win=windowFor(scene,2001);if(!win)return;
  }
  root=attach(win);root.setUserInteractionEnabled_(false);
  marker=view(root);marker.setFrame_([0,0,96,96]);marker.setAutoresizingMask_(45);
  photo=view(marker,'UIImageView');photo.setContentMode_(1);
  preferences();loop(epoch);
}
function toggle(on){
  if(enabled===!!on)return;
  enabled=!!on;life++;
  if(enabled){mount(life);return;}
  if(menu){menu.setHidden_(true);menu.setUserInteractionEnabled_(false);menu.setRootViewController_(null);}
  if(photo){photo.stopAnimating();photo.setAnimationImages_(null);photo.setImage_(null);}
  if(marker){marker.layer().removeAnimationForKey_('motion');marker.removeFromSuperview();}
  if(win){win.setHidden_(true);win.setRootViewController_(null);}
  marker=root=photo=menuRoot=bar=opts=tools=drag=summary=dragOrigin=null;
  parts=[];slots=[];frames=[];lastImage='';editing=shown=false;
}
onSwitch(toggle);onPrefs(preferences);toggle(true);
})();
