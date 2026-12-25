import { Parts, Point, sides } from './cyclist-geometry';
import type { StyleId } from './wardrobe';

type Costume = Exclude<StyleId,'classic'>;
const cream=0xfff0d9, chalk=0xf4f7f8, charcoal=0x202531, black=0x181821, gold=0xf2b848;
const chestnut=0x82462e, red=0xca2e26, dark=0x182a49, silver=0xacbccb, orange=0xe95420;
const duck=0xffd633, feather=0xffeb82, bill=0xff8515, ochre=0xe6a017, fur=0xe58738;
const denim=0x33618b;
const bodyColor = {street:0xf35229,suit:dark,shiba:fur,space:chalk,duck};
const trim = {street:0xbc2c1a,suit:0x253f66,shiba:0xbc541f,space:silver,duck:ochre};
const legColor = {...bodyColor,street:denim};
const gloveColor = {classic:charcoal, street:0x335651,suit:0x6d3923,shiba:cream,space:chalk,duck};

export function shirt(m:Parts, kind:Costume) {
  const base=bodyColor[kind], edge=trim[kind], slim=kind==='suit';
  m.form(base,[
    [.003,.138,.115,0,0,edge],[.034,.158,.125,0,0,edge],[.061,.161,.127,0,0,edge],
    [.065,slim?.157:.173,.129],[.095,slim?.154:.174,.128],[.173,slim?.149:.164,.12],
    [.251,.16,.116],[.31,.164,.121],[.409,.188,.126],[.49,.195,.119],
    [.542,.193,.107],[.567,.171,.09],[.589,.121,.081],[.604,.081,.071],
    [.61,.04,.041,0,0,edge],
  ],undefined,undefined,24);
  if (kind==='street') {
    // 立體帽沿、抽繩與袋鼠口袋
    m.oval(0xb72f21,[0,.502,.099],[.149,.108,.066],[.27,0,0],16);
    m.oval(0xe54017,[0,.54,.11],[.147,.088,.066],[.3,0,0],16);
    m.tube(0xff7543,[[-.115,.561,-.063],[-.12,.573,.063],[-.089,.568,.142],[0,.531,.168],[.091,.568,.139],[.12,.573,.063],[.115,.561,-.063]],.019,22);
    m.oval(0xd5391d,[0,.217,-.105],[.119,.094,.025]);
    for(const s of sides) {
      m.oval(gold,[s*.056,.55,-.097],[.009,.009,.005]);
      m.tube(cream,[[s*.056,.55,-.097],[s*.048,.478,-.121],[s*.049,.38,-.126]],.0045);
      m.rod(charcoal,[s*.049,.38,-.126],[s*.049,.359,-.124],.005);
      m.rod(0xff8753,[s*.094,.24,-.121],[s*.073,.284,-.118],.004);
    }
  } else if (kind==='suit') {
    // 深色翻領與對比襯衫，領帶結隨胸口一起傾斜。
    m.form(chalk,[[.302,.006,.01,-.121],[.419,.047,.015,-.119],[.518,.073,.018,-.109],
      [.562,.087,.017,-.089],[.595,.066,.017,-.072],[.62,.047,.01,-.06]],undefined,undefined,12);
    for(const s of sides) {
      m.form(trim.suit,[[.292,.004,.006,-.126,s*.008],[.426,.031,.018,-.121,s*.059],
        [.505,.04,.017,-.109,s*.095],[.517,.026,.016,-.101,s*.085],[.537,.036,.018,-.097,s*.094],
        [.591,.018,.014,-.065,s*.069],[.604,.006,.008,-.059,s*.061]],undefined,undefined,10);
      m.rod(chalk,[s*.059,.599,-.077],[s*.03,.527,-.134],.019,.003);
      m.tube(0x0e172c,[[s*.059,.11,.126],[s*.082,.308,.106],[s*.093,.481,.105],[s*.111,.57,.073]],.002);
    }
    m.form(red,[[.341,.004,.004,-.137],[.371,.027,.013,-.137],[.515,.014,.008,-.134],[.536,.016,.008,-.128]]);
    m.oval(0xb51c29,[0,.546,-.12],[.026,.023,.018]);
    m.rod(chalk,[.091,.462,-.113],[.141,.474,-.088],.007);
    for(let i=0;i<3;i++) m.oval(gold,[0,.29-i*.067,-.123],[.009,.009,.006]);
  } else if (kind==='shiba') {
    m.oval(cream,[0,.323,-.071],[.118,.246,.069],undefined,18);
    for (const s of sides) {
      for (let i=0;i<4;i++) m.oval(0xf09b46,[s*(.154-i*.024),.531-i*.012,.071],[.038,.061,.036],[0,0,s*.41]);
    }
    m.form(red,[[.513,.128,.095],[.539,.164,.11],[.564,.155,.107],[.586,.112,.093],[.609,.081,.065]]);
    m.oval(0xe63c26,[0,.492,.103],[.082,.084,.027]);
    m.oval(gold,[0,.517,-.115],[.034,.034,.009]);
    m.oval(cream,[0,.517,-.121],[.019,.019,.009]);
  } else if (kind==='space') {
    m.form(charcoal,[[.101,.168,.129],[.145,.168,.13],[.15,.166,.13,0,0,silver]]);
    m.form(silver,[[.533,.16,.104],[.569,.163,.104],[.583,.129,.101,0,0,charcoal],[.618,.107,.086]]);
    m.block(charcoal,[0,.393,-.124],[.222,.16,.051],.016);
    m.block(silver,[0,.393,-.14],[.202,.146,.031],.01);
    m.block(dark,[0,.418,-.159],[.16,.049,.01]);
    for (let i=0;i<4;i++) m.block(i===3?orange:0x60dafa,[i*.04-.059,.364,-.163],[.026,.021,.018]);
    for (const s of sides) m.tube(0x60748d,[[s*.052,.413,-.15],[s*.139,.322,-.108],[s*.15,.187,-.051],[s*.136,.172,.089]],.014);
  } else {
    m.oval(feather,[0,.308,-.068],[.131,.249,.071],undefined,16);
    for (const s of sides) {
      m.oval(0xd72628,[s*.052,.521,-.117],[.056,.045,.017],[0,-s*.31,s*.23]);
      for(let i=0;i<3;i++) {
        m.oval(i%2?0xffe574:duck,[s*(.215-i*.026),.4+i*.04,.09],[.059,.146-i*.015,.049],[.53,0,s*.42],12);
      }
    }
    m.oval(0xa41028,[0,.523,-.129],[.028,.026,.021]);
  }
}

function straps(m:Parts,kind:Costume) {
  const band=kind==='suit'?0x39211b:kind==='shiba'?0x971b16:kind==='duck'?0x284c89:charcoal;
  for (const s of sides) {
    const x=s*.11;
    const points:Point[]=[[s*.148,.19,.137],[s*.146,.316,.105],[x,.481,.111],[x,.584,.071],
      [x,.607,.003],[x,.57,-.085],[s*.14,.476,-.097],[s*.167,.34,-.042],[s*.156,.203,.052],[s*.142,.178,.165]];
    m.tube(band,points,.014,21);
    m.block(kind==='suit'?gold:silver,[x,.47,.122],[.033,.029,.017],.003);
    m.block(band,[x,.47,.133],[.022,.014,.004]);
  }
}

function paw(m:Parts, color:number, x:number,y:number,z:number,r:number) {
  m.oval(color,[x,y-r*.28,z],[r*.58,r*.48,r*.14]);
  for(const i of [-1,0,1]) m.oval(color,[x+i*r*.55,y+r*(.58-Math.abs(i)*.2),z],
    [r*.21,r*.26,r*.14],[0,0,-i*.35],8);
}

export function backpack(m:Parts,kind:Costume) {
  straps(m,kind);
  if (kind==='street') {
    m.block(0x264841,[0,.238,.173],[.255,.313,.146],.049);
    m.block(0x49766c,[0,.232,.194],[.241,.287,.126],.043);
    m.block(0xb39967,[0,.143,.224],[.236,.099,.071],.019);
    m.block(0x294c46,[0,.218,.243],[.187,.095,.058],.016);
    m.block(gold,[0,.314,.257],[.044,.045,.005],.004,[0,0,.785]);
    m.rod(black,[-.092,.239,.272],[.092,.239,.272],.004);
    m.block(gold,[.065,.225,.277],[.01,.029,.004]);
    m.tube(cream,[[-.039,.378,.156],[-.022,.43,.152],[.022,.43,.152],[.039,.378,.156]],.008);
  } else if (kind==='suit') {
    m.block(0x301f22,[0,.197,.178],[.366,.215,.09],.015);
    m.block(0x643821,[0,.202,.209],[.358,.188,.049],.009);
    m.block(0x7d482b,[0,.246,.228],[.355,.108,.019],.009);
    m.tube(0x37242a,[[-.056,.291,.178],[-.045,.342,.178],[.045,.342,.178],[.056,.291,.178]],.011);
    for(const s of sides) {
      m.block(gold,[s*.127,.196,.244],[.038,.038,.019],.005);
      m.block(0x5b311f,[s*.127,.197,.255],[.024,.011,.005]);
      m.rod(0xc58045,[s*.172,.111,.236],[s*.172,.294,.236],.002);
      m.rod(gold,[s*.055,.299,.174],[s*.055,.321,.177],.013);
    }
    m.rod(0xc58045,[-.17,.119,.236],[.17,.119,.236],.002);
  } else if (kind==='shiba') {
    m.block(0x891722,[0,.24,.176],[.251,.25,.147],.051);
    m.block(red,[0,.239,.21],[.243,.238,.129],.054);
    m.oval(0xe43e27,[0,.225,.262],[.103,.101,.043],undefined,16);
    paw(m,cream,0,.226,.304,.072);
    for(const s of sides) m.oval(gold,[s*.111,.251,.258],[.011,.018,.013]);
  } else if (kind==='space') {
    m.block(0x536981,[0,.274,.197],[.272,.348,.164],.027);
    m.block(chalk,[0,.275,.243],[.244,.328,.105],.023);
    m.block(charcoal,[0,.328,.294],[.189,.123,.019],.009);
    m.block(orange,[0,.245,.3],[.187,.019,.011]);
    for(let i=0;i<4;i++) m.block(i===0?0x55e8ff:silver,[0,.366-i*.025,.302],[.156,.011,.01]);
    for(let i=-1;i<=1;i++) m.oval(i===1?orange:0x34486b,[i*.052,.181,.293],[.018,.018,.009]);
    for(const s of sides) {
      m.form(silver,[[0,.026,.026],[.022,.042,.042],[.058,.043,.043,0,0,orange],[.072,.043,.043,0,0,orange],
        [.074,.043,.043],[.23,.043,.043],[.248,.043,.043,0,0,orange],[.256,.043,.043],[.271,.025,.025],[.282,.003,.003]],
        [s*.153,.13,.201],undefined,12);
      m.tube(charcoal,[[s*.154,.139,.202],[s*.154,.087,.188],[s*.115,.075,.166],[s*.084,.121,.157]],.012);
    }
  } else {
    m.block(0x16355c,[0,.234,.178],[.287,.254,.146],.049);
    m.block(0x2c69b3,[0,.222,.214],[.282,.217,.11],.039);
    m.rod(gold,[-.136,.275,.267],[.136,.275,.267],.008);
    m.oval(duck,[0,.218,.261],[.085,.077,.036],undefined,16);
    m.oval(bill,[0,.195,.302],[.05,.015,.026]);
    for(const s of sides) {
      m.oval(black,[s*.035,.225,.294],[.01,.013,.008]);
      m.oval(feather,[s*.156,.247,.205],[.035,.104,.029],[.15,0,-s*.64]);
      m.oval(duck,[s*.142,.217,.203],[.044,.086,.038],[.19,0,-s*.87]);
    }
    for(const i of [-1,0,1]) m.rod(gold,[i*.023,.278,.281],[i*.038,.332-.011*Math.abs(i),.281],.023,.004);
  }
}

export function sleeves(upper:Parts, lower:Parts, s:number, kind:Costume) {
  const fill=bodyColor[kind], edge=trim[kind], width=kind==='suit'?.062:.072;
  upper.form(fill,[
    [-.08,.01,.01],[-.062,.053,.053],[-.037,.078,.078],[.027,.081,.08],
    [.125,width,.071],[.173,width,.069],[.178,width+.001,.072,0,0,kind==='space'?orange:fill],
    [.201,width,.069,0,0,kind==='space'?orange:fill],[.202,width,.068],[.245,width-.007,.063],
    [.283,.056,.059],[.311,.054,.055],[.34,.045,.043],[.361,.012,.01]
  ],undefined,undefined,14);
  upper.oval(fill,[0,.307,0],[.056,.057,.053]);
  lower.form(fill,[
    [-.036,.01,.01],[-.022,.048,.049],[.026,.056,.057],[.074,width-.008,.062],
    [.16,width-.014,.053],[.207,.05,.05],[.224,.048,.048,0,0,edge],
    [.229,.045,.045,0,0,edge],[.248,.043,.043,0,0,edge],[.252,.043,.043,0,0,kind==='suit'?chalk:fill],
    [.267,.039,.039,0,0,kind==='suit'?chalk:fill],[.272,.028,.028,0,0,edge]
  ],undefined,undefined,12);
  if(kind==='suit') {
    for(let i=0;i<3;i++) lower.oval(gold,[-s*(.05-.003*i),.214+i*.012,0],[.004,.004,.004],undefined,6);
  } else if(kind==='street') {
    for(const x of [-.009,.009]) upper.tube(cream,[[-s*.078,.015,x],[-s*.072,.172,x],[-s*.055,.292,x]],.005);
  } else if(kind==='space') {
    upper.oval(dark,[-s*.077,.081,0],[.008,.047,.047]);
    upper.hoop(0xffffff,[-s*.085,.081,0],.029,.004,16);
    upper.rod(orange,[-s*.085,.044,.032],[-s*.085,.118,-.034],.004);
    for(let i=0;i<3;i++) lower.rod(silver,[0,.062+i*.035,0],[0,.076+i*.035,0],.064-.002*i,.064-.002*i,14);
  } else if(kind==='duck') {
    for(let i=0;i<3;i++) upper.oval(i%2?duck:feather,[-s*.058,.137+i*.038,-.016+i*.034],[.046,.108,.035],[.15,0,-s*.28]);
  } else {
    lower.oval(cream,[-s*.018,.202,.001],[.039,.076,.051]);
  }
}

export function cuff(lower:Parts, kind:StyleId) {
  const color=gloveColor[kind];
  lower.form(color,[
    [.259,.029,.029],[.263,.037,.036],[.272,.037,.037,0,0,kind==='space'?orange:color],
    [.286,.036,.035,0,0,kind==='space'?orange:color],[.287,.035,.034],[.299,.033,.032]
  ],undefined,undefined,12);
}

export function glove(m:Parts,s:number,kind:Costume) {
  const color=gloveColor[kind];
  if(kind==='shiba') {
    m.oval(cream,[0,.04,0],[.058,.067,.048]);
    for(const i of [-1,0,1]) m.oval(cream,[i*.034,.084-.009*Math.abs(i),.004],[.025,.031,.034]);
    paw(m,0x9b433b,0,.055,.047,.043);
    return;
  }
  if(kind==='duck') {
    m.oval(duck,[0,.046,0],[.055,.065,.042]);
    for(const i of [-1,0,1]) m.oval(i?feather:duck,[i*.028,.072,.022],[.022,.052,.025],[0,0,-i*.22]);
    return;
  }
  m.oval(color,[0,.041,0],[.043,.058,.036]);
  m.oval(color,[s*.034,.058,-.021],[.017,.036,.016],[.42,0,-s*.41]);
  for(let i=0;i<4;i++) {
    m.oval(color,[(i-1.5)*.019,.079,-.009],[.011,.029,.016],[-.48,0,0],8);
  }
  if(kind==='suit') {
    for(const i of [-1,0,1]) m.rod(0x9c5c37,[i*.017,.028,.033],[i*.014,.063,.035],.002);
  } else {
    m.block(kind==='space'?charcoal:cream,[0,.044,.034],[.059,.035,.008],.004);
    m.rod(orange,[-.019,.044,.039],[.019,.044,.039],.005);
  }
}

export function outfitHips(m:Parts, kind:Costume) {
  m.form(legColor[kind],[
    [-.089,.031,.025,.012],[-.081,.116,.072,.025],[-.055,.146,.11,.026],
    [.006,.159,.131,.013],[.067,.151,.118,-.02],[.107,.137,.106,-.057],
    [.137,.089,.064,-.06],[.142,.01,.01,-.07]
  ],undefined,undefined,20);
  if(kind==='shiba') {
    m.tube(0xc85c1c,[[0,0,.108],[.046,.017,.185],[.054,.101,.224],[-.006,.137,.248],[-.073,.1,.239]],.043,14,10);
    m.tube(cream,[[-.063,.119,.246],[-.084,.078,.234],[-.048,.043,.233],[-.014,.064,.244]],.037,10,10);
    m.oval(cream,[-.012,.068,.244],[.038,.043,.038]);
  } else if(kind==='duck') {
    for (const i of [-1,1,0]) m.oval(i?feather:duck,[i*.046,.057,.164],[.05,.045,i?.088:.105],[-.43,i*.36,0],12);
  } else if(kind==='street' || kind==='suit') {
    for(const s of sides) m.block(kind==='street'?0x294f74:dark,[s*.081,.013,.118],[.085,.083,.011],.004,[0,s*.51,0]);
  }
}

export function pants(upper:Parts, lower:Parts, s:number, kind:Costume) {
  const base=legColor[kind], formal=kind==='suit';
  const knee=kind==='duck'?bill:base;
  const cuff=kind==='street'?0x7799bb:kind==='space'?charcoal:kind==='shiba'?cream:kind==='duck'?0xfb9519:dark;
  upper.form(base,[
    [-.063,.011,.011],[-.045,.063,.065],[0,.081,.104],[.075,.086,.106],
    [.152,.084,.097],[.213,.081,.091,-.005],[.285,.076,.087,-.008],[.317,.073,.077,-.003],
    [.344,.072,.076,-.003,0,kind==='duck'?feather:base],[.348,.067,.069,0,0,knee],
    [.383,.066,.069,0,0,knee],[.433,.059,.061,0,0,knee],[.461,.056,.053,0,0,knee],
    [.484,.041,.041,0,0,knee],[.496,.014,.015,0,0,knee],
  ],undefined,undefined,14);
  upper.oval(knee,[0,.444,0],[.06,.059,.061]);
  lower.form(knee,[
    [-.036,.011,.011],[-.012,.052,.05],[.026,.054,.055],[.088,.058,.064,.01],
    [.161,.056,.062,.016],[.233,.049,.053,.01],[.304,.047,.05,.006],[.349,.045,.046,.004],
    [.371,.047,.047,.004,0,cuff],[.401,.046,.046,0,0,cuff],[.406,.04,.042,0,0,cuff],
    [.427,.035,.037,0,0,cuff],[.452,.033,.033,0,0,cuff]
  ],undefined,undefined,12);
  if (formal || kind==='street') {
    const edge=formal?0x263958:0xb68756;
    upper.tube(edge,[[-s*.087,.083,0],[-s*.082,.215,0],[-s*.072,.34,0],[-s*.059,.434,0]],.0026);
    lower.tube(edge,[[-s*.052,.014,0],[-s*.057,.149,0],[-s*.046,.346,0]],.0026);
    if(!formal) upper.block(0x345373,[-s*.081,.199,.018],[.009,.084,.108],.004);
  } else if(kind==='space') {
    upper.block(0xa6bac9,[-s*.078,.226,.009],[.043,.139,.115],.019);
    upper.block(orange,[-s*.101,.18,.009],[.004,.024,.106]);
    lower.rod(silver,[0,.031,0],[0,.112,.011],.064,.066,16);
    lower.rod(orange,[0,.209,.013],[0,.241,.01],.055,.055,16);
  }
}

export function shoes(m:Parts,s:number,kind:Costume) {
  if(kind==='duck') {
    m.oval(bill,[0,.045,.083],[.054,.058,.079]);
    m.oval(0xf46d0c,[0,.022,-.016],[.076,.024,.119],undefined,14);
    for(const i of [-1,0,1]) m.oval(bill,[i*.044,.024,-.08],[.037,.028,i?.074:.094],[-.065,-i*.34,0]);
    return;
  }
  if(kind==='shiba') {
    m.oval(cream,[0,.055,.069],[.066,.063,.123]);
    m.oval(0x9e684f,[0,.014,.047],[.063,.024,.123]);
    for(const i of [-1,0,1]) {
      m.oval(cream,[i*.041,.039,-.043],[.031,.038,.069],undefined,10);
      m.oval(chestnut,[i*.04,.033,-.106],[.009,.014,.013],undefined,6);
    }
    paw(m,0x9e5141,0,.06,.189,.039);
    return;
  }
  if(kind==='space') {
    m.block(charcoal,[0,.016,.032],[.124,.044,.278],.018);
    m.block(silver,[0,.052,.033],[.124,.058,.279],.024);
    m.block(chalk,[0,.079,.089],[.116,.093,.161],.033);
    m.block(orange,[0,.088,.163],[.105,.029,.018],.006);
    for (let i=0;i<3;i++) m.rod(chalk,[-.051,.083,-.047+i*.024],[.051,.083,-.047+i*.024],.011);
    return;
  }
  const canvas=kind==='street', upper=canvas?0xb93224:0x512816, sole=canvas?cream:black;
  m.oval(sole,[0,.015,.039],[.055,.018,.147]);
  m.oval(upper,[0,.043,.039],[.053,.033,.141],[-.042,0,0],14);
  m.oval(upper,[0,.067,.099],[.05,.04,.075]);
  for(let i=0;i<4;i++) {
    m.rod(canvas?cream:0x311b19,[-.036,.068+i*.003,-.002+i*.016],[.036,.069+i*.003,.009+i*.016],.0045);
  }
  if(canvas) {
    m.oval(cream,[0,.039,-.066],[.047,.024,.047]);
    m.oval(cream,[s*.046,.052,.095],[.006,.02,.02]);
    m.block(cream,[0,.068,.172],[.031,.032,.006]);
  } else {
    m.block(black,[0,.014,.127],[.084,.024,.081],.006);
    m.oval(0x713c21,[0,.045,-.039],[.051,.028,.066],undefined,14);
    m.rod(chestnut,[-.038,.039,.161],[.038,.039,.161],.004);
  }
}
