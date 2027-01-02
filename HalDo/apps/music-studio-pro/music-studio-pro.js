/* HalDo Musik Studio Pro Max Professional — native HalDo shell integration */
(function () {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store || H.MusicStudio && H.MusicStudio.__nativePro) return;

  var KEY = 'music_studio_pro_v1';
  // Prefer the unified HalDo media service when it implements the requested
  // capability; retain the local ACE-Step bridge as a capability-level fallback.
  // The local adapter may alias itself as services.music for legacy callers.
  function getMusicService(capability){
    var services=window.HalDoServices||{};
    var unified=services.music;
    var local=services.musicLocal;
    if(unified&&unified!==local&&typeof unified[capability]==='function')return unified;
    if(local&&typeof local[capability]==='function')return local;
    if(unified&&typeof unified[capability]==='function')return unified;
    return null;
  }
  var TRACKS = [
    {id:'kick',name:'Kick',kind:'drum',color:'#fb7185',vol:.85,pan:0},
    {id:'snare',name:'Snare',kind:'drum',color:'#fbbf24',vol:.72,pan:0},
    {id:'hat',name:'Hi-Hat',kind:'drum',color:'#38bdf8',vol:.42,pan:.08},
    {id:'bass',name:'Bass',kind:'synth',color:'#a78bfa',vol:.68,pan:0},
    {id:'chords',name:'Chords',kind:'synth',color:'#34d399',vol:.42,pan:-.18},
    {id:'lead',name:'Lead',kind:'synth',color:'#f472b6',vol:.55,pan:.18},
    {id:'vocal',name:'Vocal Synth',kind:'synth',color:'#f97316',vol:.32,pan:0},
    {id:'piano',name:'Piano Roll',kind:'synth',color:'#60a5fa',vol:.48,pan:0}
  ];
  var MAX_SONG_DURATION_SECONDS = 600;
  var SUPPORTED_PROVIDER_CREATION_MODES = Object.freeze([
    'auto','description-to-song','lyrics-to-song','instrumental-first','with-vocals'
  ]);
  var WAV_EXPORT_CHUNK_SECONDS = 12;
  var WAV_EXPORT_PRE_ROLL_SECONDS = 3.5;
  var MIN_ARRANGEMENT_BARS = 8;
  var MAX_ARRANGEMENT_BARS = 600;
  var ARRANGEMENT_BAR_STEP = 8;
  var ARRANGEMENT_PAGE_BARS = 32;
  function maxArrangementBarsForTempo(bpm){
    var tempo=Math.max(40,Math.min(240,Number(bpm)||110));
    var secondsPerBar=240/tempo;
    return Math.max(MIN_ARRANGEMENT_BARS,Math.min(MAX_ARRANGEMENT_BARS,Math.floor(MAX_SONG_DURATION_SECONDS/secondsPerBar)));
  }
  function normalizedArrangementBars(value){
    var count=Number(value);
    if(!Number.isFinite(count)||count<MIN_ARRANGEMENT_BARS)count=MIN_ARRANGEMENT_BARS;
    count=Math.ceil(count/ARRANGEMENT_BAR_STEP)*ARRANGEMENT_BAR_STEP;
    return Math.max(MIN_ARRANGEMENT_BARS,Math.min(MAX_ARRANGEMENT_BARS,count));
  }
  function ensureArrangementCapacity(arrangement,barIndex){
    var next=Array.isArray(arrangement)?arrangement.slice(0,MAX_ARRANGEMENT_BARS):[];
    var index=Math.max(0,Math.floor(Number(barIndex)||0));
    var target=next.length;
    if(index>=target)target=normalizedArrangementBars(index+1);
    while(next.length<target)next.push(null);
    return next;
  }
  var MAX_AUDIO_ASSET_BYTES = 20*1024*1024;
  var MUSIC_CATALOG = window.HalDoMusicCatalog && Array.isArray(window.HalDoMusicCatalog.instruments)
    ? window.HalDoMusicCatalog
    : {version:'fallback',regions:[],genres:[{id:'world',name:'Weltmusik'},{id:'ezidi',name:'Êzîdî'},{id:'kurdish',name:'Kurdisch'},{id:'pop',name:'Pop'},{id:'folk',name:'Folk'}],forms:[{id:'none',name:'Keine besondere regionale Form',region:'global',kind:'none'}],instruments:[
      {id:'tembur',name:'Tembûr'},{id:'daf',name:'Daf'},{id:'duduk',name:'Duduk'},{id:'saz',name:'Saz / Bağlama'},{id:'piano',name:'Klavier'},
      {id:'strings',name:'Streicher'},{id:'guitar',name:'Gitarre'},{id:'synth',name:'Synthesizer'},{id:'drums',name:'Schlagzeug'},
      {id:'oud',name:'Oud'},{id:'qanun',name:'Kanun'},{id:'ney',name:'Ney'},{id:'darbuka',name:'Darbuka'},{id:'zurna',name:'Zurna'},
      {id:'kaval',name:'Kaval'},{id:'flute',name:'Querflöte'},{id:'violin',name:'Violine'},{id:'cello',name:'Cello'},
      {id:'bass',name:'E-Bass'},{id:'electric-guitar',name:'E-Gitarre'},{id:'percussion',name:'Percussion'},{id:'tabla',name:'Tabla'},{id:'frame-drum',name:'Rahmentrommel'}
    ]};
  var SONG_INSTRUMENTS = MUSIC_CATALOG.instruments.map(function(item){return {id:item.id,name:item.name};});
  var LEGACY_REGIONAL_FORMS = [
    ['arabesk','Arabesk'],['turku','Türküler'],['bar','Bar'],['karsilama','Karşılama'],['bengi','Bengi'],
    ['ciftetelli','Çiftetelli'],['oyun-havasi','Oyun Havası'],['teke-zortlatmasi','Teke Zortlatması'],
    ['bozlak','Bozlak'],['hoyrat','Hoyrat'],['gurbet-havasi','Gurbet Havası'],['agıt','Ağıt'],['ninni','Ninni'],
    ['deyis','Deyiş'],['taksim','Taksim'],['pesrev','Peşrev'],['saz-semaisi','Saz Semaisi'],
    ['sufi','Sufi-Musik'],['mehter','Mehter'],['zajal','Zajal'],['iraqi-maqam','Irakischer Maqam'],
    ['khaleeji','Khaleeji'],['malouf','Malouf'],['rai','Raï'],['chaabi','Chaabi'],['gnawa','Gnawa'],
    ['mugham','Mugham'],['dangdut','Dangdut'],['qawwali','Qawwali'],['bhangra','Bhangra'],
    ['son-cubano','Son Cubano'],['vallenato','Vallenato'],['merengue','Merengue'],['dancehall','Dancehall'],
    ['calypso','Calypso'],['soca','Soca'],['kompa','Kompa'],['bluegrass','Bluegrass'],['funk','Funk'],
    ['disco','Disco'],['house','House'],['techno','Techno'],['trance','Trance'],['drum-and-bass','Drum and Bass'],
    ['dubstep','Dubstep'],['uk-garage','UK Garage']
  ];
  function sortedMusicItems(items){
    return (Array.isArray(items)?items:[]).slice().sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'de');});
  }
  function allMusicForms(){
    var forms=(MUSIC_CATALOG.forms||[]).slice();
    LEGACY_REGIONAL_FORMS.forEach(function(entry){
      if(!forms.some(function(item){return item.id===entry[0];}))forms.push({id:entry[0],name:entry[1],region:'global',kind:'Weitere Musikform',providerPolicy:'community-review'});
    });
    return forms;
  }
  function musicCatalogOptions(items,selected,showKind,showRegion){
    return sortedMusicItems(items).map(function(item){
      var label=String(item.name||item.id);
      if(showKind&&item.kind&&item.kind!=='none')label+=' · '+item.kind;
      if(showRegion&&item.region){
        var region=(MUSIC_CATALOG.regions||[]).find(function(candidate){return candidate.id===item.region;});
        if(region)label+=' · '+region.name;
      }
      return '<option value="'+esc(item.id)+'" '+(selected===item.id?'selected':'')+'>'+esc(label)+'</option>';
    }).join('');
  }
  function musicFormNeedsApproval(formId){
    var form=allMusicForms().find(function(item){return item.id===formId;});
    return !!(form&&form.providerPolicy==='protected-cultural-review');
  }
  function musicFormApprovalMissing(draft){
    return musicFormNeedsApproval(draft&&draft.regionalForm)&&draft.culturalApprovalForm!==draft.regionalForm;
  }
  function localInstrumentFamily(item){
    if(!item)return 'generic';
    var source=(String(item.id||'')+' '+String(item.name||'')+' '+String(item.family||'')).toLocaleLowerCase();
    if(/akkordeon|accordion|melodeon|handzuginstrument|knopfakkordeon|freireed|free-reed/.test(source))return 'free-reed';
    if(/piano|klavier|tasten|keyboard|hackbrett|psalterium|holzstabspiel|marimba|xylophon/.test(source))return 'keys';
    if(/gestrich|streich|geige|violin|fiedel|gamben|crwth|rabab|erhu|haegeum|gadulka|kemen|viol/.test(source))return 'bowed';
    if(/flöte|flute|rohrblatt|oboe|schalmei|klarinette|duduk|qern|trutruca|naturblasinstrument/.test(source))return 'wind';
    if(/trommel|schlagzeug|percussion|drum|darbuk/.test(source))return 'percussion';
    if(/bass/.test(source))return 'bass';
    if(/laute|zither|saiten|harfe|gitarre|oud|saz|tanb|temb|dutar|sitar|vina|veena|lamellophon|musikbogen/.test(source))return 'plucked';
    if(/synth|elektron/.test(source))return 'electronic';
    return 'generic';
  }
  function localToneSpec(family,item){
    var spec={family:family,instrumentId:item&&item.id||'haldo-generic',instrumentName:item&&item.name||'HalDo generisch',
      waveform:'triangle',cutoff:3200,attack:.012,sustain:.36,decayPoint:.55,vibratoHz:0,vibratoDepth:0,label:'generische HalDo-Synthese'};
    if(family==='plucked')Object.assign(spec,{waveform:'triangle',cutoff:2450,attack:.003,sustain:.11,decayPoint:.42,label:'gezupfte Synth-Näherung'});
    else if(family==='bowed')Object.assign(spec,{waveform:'sawtooth',cutoff:1850,attack:.055,sustain:.72,decayPoint:.88,vibratoHz:5.1,vibratoDepth:2.5,label:'gestrichene Synth-Näherung'});
    else if(family==='free-reed')Object.assign(spec,{waveform:'square',cutoff:2350,attack:.022,sustain:.64,decayPoint:.82,vibratoHz:4.2,vibratoDepth:1.2,label:'Freireed-Synth-Näherung'});
    else if(family==='wind')Object.assign(spec,{waveform:'sine',cutoff:2850,attack:.035,sustain:.58,decayPoint:.86,vibratoHz:4.7,vibratoDepth:1.8,label:'Bläser-Synth-Näherung'});
    else if(family==='keys')Object.assign(spec,{waveform:'triangle',cutoff:3650,attack:.004,sustain:.22,decayPoint:.62,label:'Tasten-Synth-Näherung'});
    else if(family==='bass')Object.assign(spec,{waveform:'sawtooth',cutoff:900,attack:.008,sustain:.48,decayPoint:.78,label:'Bass-Synth-Näherung'});
    else if(family==='electronic')Object.assign(spec,{waveform:'sawtooth',cutoff:4700,attack:.008,sustain:.62,decayPoint:.72,label:'elektronische Synth-Näherung'});
    else if(family==='percussion')Object.assign(spec,{waveform:'triangle',cutoff:1500,attack:.002,sustain:.08,decayPoint:.36,label:'generische Drum-Spur'});
    return spec;
  }
  function localPercussionSpec(item){
    var spec={kind:'generic',instrumentId:item&&item.id||'haldo-drum',instrumentName:item&&item.name||'HalDo generisch',
      kickStart:145,kickEnd:42,kickDuration:.24,snareNoise:.19,snareCutoff:1200,hatNoise:.045,hatCutoff:6500,label:'generische Drum-Spur'};
    if(!item)return spec;
    var id=String(item.id||'').toLowerCase();
    if(['daf','def','frame-drum','pandeiro','tambourine'].includes(id)){
      Object.assign(spec,{kind:'frame-drum',kickStart:118,kickEnd:52,kickDuration:.26,snareNoise:.22,snareCutoff:880,hatCutoff:5900,label:'Rahmentrommel-Synth-Näherung'});
    }else if(id==='kalangu'){
      Object.assign(spec,{kind:'talking-drum',kickStart:136,kickEnd:66,kickDuration:.18,snareNoise:.25,snareCutoff:1050,hatNoise:.04,hatCutoff:6200,label:'Sprechtrommel-Synth-Näherung'});
    }else if(id==='tabla'){
      Object.assign(spec,{kind:'tabla',kickStart:174,kickEnd:88,kickDuration:.14,snareNoise:.12,snareCutoff:2150,hatNoise:.035,hatCutoff:7600,label:'Handtrommel-Synth-Näherung'});
    }else if(id==='darbuka'){
      Object.assign(spec,{kind:'goblet-drum',kickStart:166,kickEnd:61,kickDuration:.17,snareNoise:.14,snareCutoff:1650,hatCutoff:7200,label:'Kelchtrommel-Synth-Näherung'});
    }else if(['davul','tambour','tabla-drum','drums','tapan'].includes(id)){
      Object.assign(spec,{kind:'large-drum',kickStart:98,kickEnd:38,kickDuration:.32,snareNoise:.27,snareCutoff:780,hatCutoff:6100,label:'Großtrommel-Synth-Näherung'});
    }
    return spec;
  }
  function buildLocalTonePlan(draft){
    var selectedIds=Array.isArray(draft&&draft.instruments)?draft.instruments:[];
    var selected=selectedIds.map(function(id){return (MUSIC_CATALOG.instruments||[]).find(function(item){return item.id===id;})||null;}).filter(Boolean);
    var melodic=selected.filter(function(item){return !['percussion','generic'].includes(localInstrumentFamily(item));});
    var rolePriority={plucked:0,bowed:1,'free-reed':2,wind:3,keys:4,electronic:5,bass:6};
    melodic.sort(function(a,b){return (rolePriority[localInstrumentFamily(a)]==null?9:rolePriority[localInstrumentFamily(a)])-(rolePriority[localInstrumentFamily(b)]==null?9:rolePriority[localInstrumentFamily(b)]);});
    var first=melodic[0]||null,second=melodic[1]||first;
    var bass=selected.find(function(item){return localInstrumentFamily(item)==='bass';})||null;
    var keys=selected.find(function(item){return localInstrumentFamily(item)==='keys';})||null;
    var wind=selected.find(function(item){return localInstrumentFamily(item)==='wind';})||null;
    var percussion=selected.find(function(item){return localInstrumentFamily(item)==='percussion';})||null;
    return {
      lead:localToneSpec(first?localInstrumentFamily(first):'electronic',first),
      chords:localToneSpec(second?localInstrumentFamily(second):'keys',second),
      bass:localToneSpec('bass',bass),
      piano:localToneSpec('keys',keys),
      vocal:localToneSpec(wind?'wind':'keys',wind),
      percussion:localPercussionSpec(percussion)
    };
  }
  function localTonePlanText(plan){
    return ['Lead: '+plan.lead.instrumentName+' ('+plan.lead.label+')','Akkorde: '+plan.chords.instrumentName+' ('+plan.chords.label+')','Bass: '+plan.bass.instrumentName+' ('+plan.bass.label+')','Drums: '+plan.percussion.instrumentName+' ('+plan.percussion.label+')'].join(' · ');
  }
  var SONG_PROFILE_PRESETS = {
    'ezidi-fusion':{language:'ku-kmr',genre:'ezidi',mood:'spiritual',voice:'female',creationMode:'with-vocals',style:'traditional',regionalForm:'ezidi-folk',structure:'verse-chorus-bridge',instruments:['tembur','daf','duduk','saz','strings']},
    'pop-vocal':{language:'de',genre:'pop',mood:'hopeful',voice:'female',creationMode:'with-vocals',style:'modern',regionalForm:'none',structure:'verse-chorus-bridge',instruments:['piano','guitar','strings','drums','synth']},
    'cinematic':{language:'en',genre:'cinematic',mood:'epic',voice:'instrumental',creationMode:'instrumental-first',style:'orchestral',regionalForm:'none',structure:'cinematic-journey',instruments:['strings','piano','synth','cello','violin']},
    'electronic':{language:'en',genre:'electronic',mood:'energetic',voice:'instrumental',creationMode:'instrumental-first',style:'electronic',regionalForm:'none',structure:'instrumental-build',instruments:['synth','drums','bass','percussion']}
  };
  var DEFAULT = {
    projectName:'Mein HalDo Projekt', bpm:110, bars:4, master:.82, reverb:.18, delay:.12, selected:'sequencer', pianoNotes:[], audioAssets:[], audioClips:[],
    artistPhotoId:'side-profile', artistProfile:{name:'HalDo',tagline:'',bio:'',avatarMode:'cyborg'}, customSongProfile:null,
    songDraft:{prompt:'Ein emotionaler Song über Liebe, Heimat und Hoffnung.',lyrics:'',language:'de',genre:'world',mood:'emotional',voice:'female',profile:'auto',creationMode:'auto',style:'auto',regionalForm:'none',customStyle:'',structure:'auto',editSection:'full-song',voiceRange:'medium',voiceTone:'natural',voiceDelivery:'singing',voiceCount:1,keyScale:'auto',timeSignature:'auto',autoArrange:true,duration:180,bpm:110,instruments:['tembur','daf','duduk']},
    tracks: TRACKS.reduce(function (a,t) {
      a[t.id] = {steps:Array.from({length:16},function(){return false;}),vol:t.vol,pan:t.pan,mute:false,solo:false,send:.35};
      return a;
    }, {})
  };
  var patternCounter=0;
  function makePatternId(){patternCounter++;return 'pattern-'+Date.now().toString(36)+'-'+patternCounter.toString(36);}
  function cleanPatternData(raw){
    var clean={tracks:clone(DEFAULT.tracks),pianoNotes:[]};
    if(raw&&raw.tracks)TRACKS.forEach(function(t){
      var old=raw.tracks[t.id];if(!old)return;
      if(Array.isArray(old.steps))clean.tracks[t.id].steps=Array.from({length:16},function(_,i){return !!old.steps[i];});
      ['vol','pan','send'].forEach(function(k){if(Number.isFinite(Number(old[k])))clean.tracks[t.id][k]=Math.max(k==='pan'?-1:0,Math.min(1,Number(old[k])));});
      clean.tracks[t.id].mute=!!old.mute;clean.tracks[t.id].solo=!!old.solo;
    });
    if(raw&&Array.isArray(raw.pianoNotes))clean.pianoNotes=raw.pianoNotes.filter(function(n){return n&&Number.isInteger(n.step)&&n.step>=0&&n.step<16&&Number.isInteger(n.note)&&n.note>=48&&n.note<=83;}).slice(0,512).map(function(n){return {step:n.step,note:n.note,velocity:Math.max(.05,Math.min(1,Number(n.velocity)||.75)),duration:Math.max(.05,Math.min(1,Number(n.duration)||.22))};});
    return clean;
  }
  function clone(v){return JSON.parse(JSON.stringify(v));}
  function cleanSongDraft(raw){
    raw=raw&&typeof raw==='object'?raw:{};
    var languages=['de','en','ku-kmr','ku-sor','bad','gor','he','ar','fr','tr','es','it','la','ru'];
    var genres=(MUSIC_CATALOG.genres||[]).map(function(item){return item.id;}).concat(['world','ezidi','kurdish','pop','rock','rap','hiphop','rnb','classical','folk','electronic','cinematic','acoustic','jazz','metal','reggae','blues','country','house','techno','ambient','orchestral','soundtrack','soul','gospel','latin','arabic','persian','lofi']);
    var moods=['emotional','hopeful','joyful','romantic','melancholic','epic','calm','dark','energetic','spiritual'];
    var voices=['female','male','duet','duet-female-female','duet-male-male','duet-mixed','group-female','group-male','group-mixed','choir','call-response','lead-backing','instrumental'];
    var profiles=['auto','ezidi-fusion','pop-vocal','cinematic','electronic','custom'];
    var creationModes=['auto','description-to-song','lyrics-to-song','instrumental-first','voice-first','hummed-melody','single-track','midi-notes','develop-existing','section-replace','style-variants','karaoke','extend-song','with-vocals'];
    var styles=['auto','traditional','modern','world-fusion','acoustic','orchestral','cinematic','electronic','live-band','lofi','minimal','dance','arabesk','turku','halay','zeybek','horon','makam','fasıl','dengbej','kilam','govend','dabke','maqam','tarab','flamenco','fado','sevdalinka','salsa','cumbia','samba','tango','highlife','amapiano','gamelan','qawwali','bhajan','k-pop'];
    var regionalForms=allMusicForms().map(function(item){return item.id;});
    var structures=['auto','verse-chorus','verse-chorus-bridge','instrumental-build','cinematic-journey','ambient-evolving'];
    var editSections=['full-song','intro','verse','pre-chorus','chorus','bridge','solo','break','outro'];
    var voiceRanges=['low','medium','high','custom'];
    var voiceTones=['natural','soft','powerful','raspy','clear','airy','warm','bright','dark','emotional','restrained'];
    var voiceDeliveries=['singing','rap','spoken','humming','yodel','call-response','traditional-ornamentation'];
    var keys=['auto','C major','G major','D major','A major','E major','F major','Bb major','A minor','E minor','D minor','G minor','C minor'];
    var timeSignatures=['auto','4/4','3/4','6/8','2/4'];
    var selected=Array.isArray(raw.instruments)?raw.instruments.filter(function(id){return SONG_INSTRUMENTS.some(function(item){return item.id===id;});}):DEFAULT.songDraft.instruments.slice();
    return {
      prompt:String(raw.prompt||'').slice(0,4000),
      lyrics:String(raw.lyrics||'').slice(0,30000),
      language:languages.indexOf(raw.language)>=0?raw.language:'de',
      genre:genres.indexOf(raw.genre)>=0?raw.genre:'world',
      mood:moods.indexOf(raw.mood)>=0?raw.mood:'emotional',
      voice:voices.indexOf(raw.voice)>=0?raw.voice:'female',
      profile:profiles.indexOf(raw.profile)>=0?raw.profile:'auto',
      creationMode:creationModes.indexOf(raw.creationMode)>=0?raw.creationMode:'auto',
      style:styles.indexOf(raw.style)>=0?raw.style:'auto',
      regionalForm:regionalForms.indexOf(raw.regionalForm)>=0?raw.regionalForm:'none',
      culturalApprovalForm:allMusicForms().some(function(item){return item.id===raw.culturalApprovalForm&&item.providerPolicy==='protected-cultural-review';})?raw.culturalApprovalForm:'',
      customStyle:String(raw.customStyle||'').slice(0,500),
      structure:structures.indexOf(raw.structure)>=0?raw.structure:'auto',
      editSection:editSections.indexOf(raw.editSection)>=0?raw.editSection:'full-song',
      voiceRange:voiceRanges.indexOf(raw.voiceRange)>=0?raw.voiceRange:'medium',
      voiceTone:voiceTones.indexOf(raw.voiceTone)>=0?raw.voiceTone:'natural',
      voiceDelivery:voiceDeliveries.indexOf(raw.voiceDelivery)>=0?raw.voiceDelivery:'singing',
      voiceCount:Math.max(1,Math.min(16,Math.floor(Number(raw.voiceCount)||1))),
      keyScale:keys.indexOf(raw.keyScale)>=0?raw.keyScale:'auto',
      timeSignature:timeSignatures.indexOf(raw.timeSignature)>=0?raw.timeSignature:'auto',
      autoArrange:raw.autoArrange!==false,
      duration:Math.max(30,Math.min(MAX_SONG_DURATION_SECONDS,Number(raw.duration)||180)),
      bpm:Math.max(40,Math.min(240,Number(raw.bpm)||110)),
      instruments:selected.slice(0,SONG_INSTRUMENTS.length),
      lastMode:['local-instrumental','ai-lyrics','ai-audio'].indexOf(raw.lastMode)>=0?raw.lastMode:'',
      lastGeneratedAt:String(raw.lastGeneratedAt||'').slice(0,40),
      lastGeneratedAudioAssetId:String(raw.lastGeneratedAudioAssetId||'').slice(0,100)
    };
  }
  function cleanSongProfile(raw){
    if(!raw||typeof raw!=='object')return null;
    var draft=cleanSongDraft(raw);
    return {
      name:String(raw.name||'Mein Klangprofil').trim().slice(0,60)||'Mein Klangprofil',
      language:draft.language,genre:draft.genre,mood:draft.mood,voice:draft.voice,
      creationMode:draft.creationMode,style:draft.style,regionalForm:draft.regionalForm,
      customStyle:draft.customStyle,structure:draft.structure,editSection:draft.editSection,
      voiceRange:draft.voiceRange,voiceTone:draft.voiceTone,voiceDelivery:draft.voiceDelivery,
      voiceCount:draft.voiceCount,keyScale:draft.keyScale,timeSignature:draft.timeSignature,
      autoArrange:draft.autoArrange,duration:draft.duration,bpm:draft.bpm,instruments:draft.instruments.slice()
    };
  }
  function cleanArtistProfile(raw){
    raw=raw&&typeof raw==='object'?raw:{};
    var modes=['ai','ki','jarvis','cyborg','robot','hologram'];
    return {
      name:String(raw.name||'HalDo').trim().slice(0,80)||'HalDo',
      tagline:String(raw.tagline||'').trim().slice(0,160),
      bio:String(raw.bio||'').trim().slice(0,1200),
      avatarMode:modes.indexOf(raw.avatarMode)>=0?raw.avatarMode:'cyborg'
    };
  }
  function load(source){
    var saved=source===undefined?H.Store.get(KEY,null):source, state=clone(DEFAULT);
    if(saved && typeof saved==='object'){
      state.projectName=String(saved.projectName||DEFAULT.projectName).slice(0,80)||DEFAULT.projectName;
      state.bpm=Math.max(40,Math.min(240,Number(saved.bpm)||110));
      state.selected=['song','sequencer','arrangement','piano','mixer','master','audio'].indexOf(saved.selected)>=0?saved.selected:'sequencer';
      state.songDraft=cleanSongDraft(saved.songDraft);
      state.artistPhotoId=['portrait','side-profile','selfie','three-quarter-profile'].indexOf(saved.artistPhotoId)>=0?saved.artistPhotoId:'side-profile';
      state.artistProfile=cleanArtistProfile(saved.artistProfile);
      state.customSongProfile=cleanSongProfile(saved.customSongProfile);
      state.audioAssets=Array.isArray(saved.audioAssets)?saved.audioAssets.filter(function(a){return a&&typeof a.id==='string'&&typeof a.name==='string';}).slice(0,200).map(function(a){return {id:a.id.slice(0,100),name:a.name.slice(0,180),type:String(a.type||'audio/*').slice(0,100),size:Math.max(0,Number(a.size)||0),duration:Math.max(0,Number(a.duration)||0),channels:Math.max(0,Number(a.channels)||0),sampleRate:Math.max(0,Number(a.sampleRate)||0)};}):[];
      state.audioClips=Array.isArray(saved.audioClips)?saved.audioClips.filter(function(c){return c&&typeof c.id==='string'&&typeof c.assetId==='string'&&state.audioAssets.some(function(a){return a.id===c.assetId;});}).slice(0,64).map(function(c){var asset=state.audioAssets.find(function(a){return a.id===c.assetId;});var duration=asset?Math.max(0.01,Number(asset.duration)||0.01):0.01;var trimStart=Math.max(0,Math.min(duration-0.01,Number.isFinite(Number(c.trimStart))?Number(c.trimStart):0));var trimEnd=Math.max(trimStart+0.01,Math.min(duration,Number.isFinite(Number(c.trimEnd))?Number(c.trimEnd):duration));return {id:c.id.slice(0,100),assetId:c.assetId.slice(0,100),bar:Math.max(0,Math.min(MAX_ARRANGEMENT_BARS-1,Math.floor(Number(c.bar)||0))),gain:Math.max(0,Math.min(1,Number.isFinite(Number(c.gain))?Number(c.gain):0.8)),pan:Math.max(-1,Math.min(1,Number.isFinite(Number(c.pan))?Number(c.pan):0)),trimStart:trimStart,trimEnd:trimEnd};}):[];
      state.bars=[1,2,4,8].indexOf(Number(saved.bars))>=0?Number(saved.bars):4;
      ['master','reverb','delay'].forEach(function(k){if(Number.isFinite(Number(saved[k])))state[k]=Math.max(0,Math.min(1,Number(saved[k])));});
      if(Array.isArray(saved.pianoNotes))state.pianoNotes=saved.pianoNotes.filter(function(n){return n&&Number.isInteger(n.step)&&n.step>=0&&n.step<16&&Number.isInteger(n.note)&&n.note>=48&&n.note<=83;}).map(function(n){return {step:n.step,note:n.note,velocity:Math.max(.05,Math.min(1,Number(n.velocity)||.75)),duration:Math.max(.05,Math.min(1,Number(n.duration)||.22))};});
      if(saved.tracks) TRACKS.forEach(function(t){
        var old=saved.tracks[t.id]; if(!old)return;
        if(Array.isArray(old.steps))state.tracks[t.id].steps=Array.from({length:16},function(_,i){return !!old.steps[i];});
        ['vol','pan','send'].forEach(function(k){if(Number.isFinite(Number(old[k])))state.tracks[t.id][k]=Math.max(k==='pan'?-1:0,Math.min(1,Number(old[k])));});
        state.tracks[t.id].mute=!!old.mute;state.tracks[t.id].solo=!!old.solo;
      });
      var used={},rawPatterns=Array.isArray(saved.patterns)?saved.patterns.slice(0,32):[];
      state.patterns=rawPatterns.map(function(p,index){
        var id=String(p&&p.id||makePatternId()).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64)||makePatternId();
        if(used[id])id=makePatternId();used[id]=true;
        var data=cleanPatternData(p);
        return {id:id,name:String(p&&p.name||('Pattern '+(index+1))).slice(0,48)||('Pattern '+(index+1)),tracks:data.tracks,pianoNotes:data.pianoNotes};
      });
      if(!state.patterns.length)state.patterns=[{id:makePatternId(),name:'Pattern 1',tracks:clone(state.tracks),pianoNotes:clone(state.pianoNotes)}];
      state.activePatternId=state.patterns.some(function(p){return p.id===saved.activePatternId;})?saved.activePatternId:state.patterns[0].id;
      var active=state.patterns.find(function(p){return p.id===state.activePatternId;});
      if(active){var activeData=cleanPatternData(active);state.tracks=activeData.tracks;state.pianoNotes=activeData.pianoNotes;}
      var validIds=state.patterns.map(function(p){return p.id;});
      var savedArrangement=Array.isArray(saved.arrangement)?saved.arrangement:[];
      var lastAudioBar=state.audioClips.reduce(function(max,clip){return Math.max(max,clip.bar);},-1);
      var arrangementLength=Math.max(MIN_ARRANGEMENT_BARS,Math.min(MAX_ARRANGEMENT_BARS,Math.ceil(Math.max(savedArrangement.length,lastAudioBar+1))));
      state.arrangement=Array.from({length:arrangementLength},function(_,i){if(Array.isArray(saved.arrangement)){var id=savedArrangement[i];return validIds.indexOf(id)>=0?id:null;}return i===0?state.activePatternId:null;});
    }else{
      state.patterns=[{id:makePatternId(),name:'Pattern 1',tracks:clone(state.tracks),pianoNotes:clone(state.pianoNotes)}];
      state.activePatternId=state.patterns[0].id;
      state.arrangement=[state.activePatternId,null,null,null,null,null,null,null];
    }
    return state;
  }
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function download(name,blob){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1500);}
  function open(){
    var state=load(), rootId='haldo-music-'+Date.now()+'-root';
    var html='<div id="'+rootId+'" class="hdms-root" data-studio-version="2026.12.23"><style>'+
      ".hdms-root{--hdms-bg:#07111d;--hdms-panel:#0d1b2b;--hdms-panel-2:#102338;--hdms-line:rgba(143,190,224,.18);--hdms-accent:#45d8ed;--hdms-gold:#f0c978;color:#edf7ff;font:13px/1.5 Inter,ui-sans-serif,system-ui,sans-serif;width:100%;height:100%;min-height:0;overflow:hidden;padding:10px;background:radial-gradient(900px 500px at 10% -10%,rgba(35,128,165,.18),transparent 58%),radial-gradient(700px 420px at 100% 0%,rgba(101,65,161,.18),transparent 55%),#07111d;box-sizing:border-box;scrollbar-color:#34546c transparent}.hdms-root *{box-sizing:border-box}.hdms-root button,.hdms-root input,.hdms-root select{font:inherit}.hdms-shell{display:grid;grid-template-columns:minmax(168px,190px) minmax(0,1fr) minmax(220px,252px);grid-template-areas:\"nav main context\";gap:9px;width:100%;height:100%;min-height:0;overflow:hidden}.hdms-nav,.hdms-context{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;max-height:100%;overflow:auto;padding:10px;border:1px solid var(--hdms-line);border-radius:13px;background:linear-gradient(160deg,rgba(0,18,38,.78),rgba(12,14,34,.58))}.hdms-nav{grid-area:nav}.hdms-main{grid-area:main;min-width:0;min-height:0;overflow:auto;padding:2px}.hdms-context{grid-area:context}.hdms-brand{display:flex;align-items:center;gap:9px;padding:3px 2px 10px;border-bottom:1px solid var(--hdms-line)}.hdms-brand-mark{display:grid;place-items:center;flex:0 0 38px;width:38px;height:38px;border:1px solid rgba(240,201,120,.35);border-radius:11px;background:rgba(240,201,120,.08);font-size:21px}.hdms-brand-copy{display:flex;flex-direction:column;min-width:0;gap:2px}.hdms-brand-copy strong{font-size:12px;line-height:1.3}.hdms-brand-copy span{font-size:9px;opacity:.65}.hdms-rail-label{font-size:9px;font-weight:850;letter-spacing:.13em;opacity:.62;padding:2px 2px 0}.hdms-tabs{display:flex;flex-direction:column;gap:6px;min-width:0;padding:0;overflow:visible}.hdms-btn{border:1px solid rgba(137,183,213,.2);background:linear-gradient(180deg,rgba(31,59,80,.82),rgba(17,36,55,.9));color:#dcebf6;border-radius:9px;padding:9px 10px;min-height:39px;cursor:pointer;transition:background .16s ease,border-color .16s ease,transform .16s ease,box-shadow .16s ease;white-space:normal;text-align:left;line-height:1.35}.hdms-btn:hover:not(:disabled){border-color:rgba(69,216,237,.52);background:linear-gradient(180deg,rgba(37,87,108,.9),rgba(20,49,68,.95));transform:translateY(-1px)}.hdms-btn:focus-visible,.hdms-step:focus-visible,.hdms-number:focus-visible{outline:2px solid var(--hdms-accent);outline-offset:2px}.hdms-btn.active{background:linear-gradient(135deg,rgba(23,151,177,.35),rgba(92,75,157,.38));border-color:rgba(69,216,237,.75);color:#fff;box-shadow:inset 0 0 0 1px rgba(69,216,237,.12),0 0 18px rgba(37,183,208,.12)}.hdms-btn:disabled{opacity:.42;cursor:not-allowed;transform:none}.hdms-nav-note{margin-top:auto;padding-top:8px;border-top:1px solid var(--hdms-line);font-size:9px;line-height:1.5;opacity:.65}.hdms-main-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:3px 3px 10px;margin-bottom:8px;border-bottom:1px solid var(--hdms-line)}.hdms-title{font-size:16px;line-height:1.25;font-weight:850;letter-spacing:.01em;color:#f5fbff}.hdms-muted{color:#a7bfd2;opacity:.88;font-size:11px;line-height:1.45}.hdms-main-head .hdms-muted{margin-top:3px}.hdms-card{padding:14px;border:1px solid var(--hdms-line);background:linear-gradient(145deg,rgba(14,32,49,.92),rgba(9,24,39,.94));border-radius:13px;margin:9px 0;box-shadow:0 8px 22px rgba(0,0,0,.13),inset 0 1px rgba(255,255,255,.025)}.hdms-card>b{display:block;color:#f1f8fd;font-size:13px;letter-spacing:.01em;margin-bottom:3px}.hdms-grid{display:grid;grid-template-columns:86px repeat(16,minmax(21px,1fr));gap:5px;min-width:540px}.hdms-step{height:30px;min-width:0;border:1px solid rgba(130,180,220,.2);border-radius:7px;background:linear-gradient(180deg,rgba(4,13,23,.82),rgba(11,25,39,.88));cursor:pointer;transition:filter .12s ease,border-color .12s ease,box-shadow .12s ease}.hdms-step:hover{border-color:rgba(69,216,237,.65);filter:brightness(1.2)}.hdms-step.on{background:linear-gradient(145deg,var(--step),rgba(8,20,34,.72));border-color:var(--step);box-shadow:0 0 13px rgba(69,216,237,.14),inset 0 0 8px rgba(255,255,255,.12)}.hdms-step.play{outline:2px solid #fff;outline-offset:1px;filter:brightness(1.35)}.hdms-label{display:flex;align-items:center;font-size:11px;font-weight:700;color:#c5d9e7;min-height:22px}.hdms-input{accent-color:var(--hdms-accent);max-width:100%;width:100%;cursor:pointer}.hdms-number{width:100%;max-width:100%;padding:8px 9px;border-radius:9px;border:1px solid rgba(137,183,213,.23);background:#091827;color:#eff8ff;min-height:35px}.hdms-number:focus,.hdms-root select:focus{border-color:var(--hdms-accent)}.hdms-root label{color:#c6d9e7;font-size:11px}.hdms-context>section{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border:1px solid var(--hdms-line);border-radius:11px;background:rgba(4,16,27,.38)}.hdms-context-title{font-size:9px;font-weight:850;letter-spacing:.13em;opacity:.67}.hdms-context label{display:flex;flex-direction:column;gap:4px;min-width:0}.hdms-context .hdms-number{width:100%}.hdms-context .hdms-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.hdms-context .hdms-actions .hdms-btn{width:100%;min-width:0;padding:8px 9px;font-size:11px}.hdms-context [data-hdms-transfer-actions]{grid-template-columns:1fr}.hdms-context .hdms-status{font-size:10px}.hdms-context .hdms-row{display:flex;flex-direction:column;gap:7px;align-items:stretch}.hdms-context .hdms-row>label{display:flex;flex-direction:column;gap:4px;flex-wrap:nowrap}.hdms-mixrow{display:grid;grid-template-columns:82px minmax(70px,1fr) minmax(70px,1fr) 44px;gap:10px;align-items:center;margin:12px 0;padding:10px;border:1px solid rgba(137,183,213,.11);border-radius:11px;background:rgba(4,16,27,.42)}.hdms-status{font-size:11px;color:#a8c3d6;min-height:20px;padding:8px 9px;border:1px solid rgba(137,183,213,.12);border-radius:9px;background:rgba(4,15,25,.5)}#hdms-viz{display:block;flex:0 1 36%;width:36%;max-width:300px;height:46px;margin:0;border:1px solid rgba(137,183,213,.17);background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(19,43,61,.38))!important;border-radius:10px;box-shadow:inset 0 0 22px rgba(0,0,0,.2)}#hdms-panel{min-width:0}.hdms-root .hdms-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hdms-root .hdms-row>label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.hdms-root select{color-scheme:dark}.hdms-root input[type=file]{color:#a9c5d7}.hdms-root [aria-live=polite]{overflow-wrap:anywhere}.hdms-song-avatar{position:relative;display:grid;place-items:center;flex:0 0 74px;width:74px;height:74px;border-radius:50%;isolation:isolate;animation:hdmsAvatarBreathe 4.8s ease-in-out infinite}.hdms-song-avatar-photo{width:64px!important;height:64px!important;border-radius:50%;object-fit:cover;object-position:50% 24%;border:2px solid rgba(240,201,120,.82);box-shadow:0 0 22px rgba(69,216,237,.25);animation:hdmsPhotoGlow 5s ease-in-out infinite}.hdms-song-avatar-ring{position:absolute;inset:0;border:1px solid rgba(69,216,237,.55);border-radius:50%;box-shadow:0 0 16px rgba(69,216,237,.2);animation:hdmsAvatarRing 6s linear infinite;pointer-events:none}.hdms-song-avatar-live{position:absolute;right:4px;bottom:5px;width:10px;height:10px;border:2px solid #07111d;border-radius:50%;background:#7ae7b2;box-shadow:0 0 9px rgba(122,231,178,.85)}.hdms-song-identity-copy{display:flex;flex-direction:column;gap:6px;min-width:0}.hdms-photo-choice{display:flex;align-items:center;gap:8px;max-width:250px}.hdms-photo-choice select{min-width:0}.hdms-song-hero{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.hdms-song-identity{display:flex;align-items:center;gap:12px;min-width:0;flex:1}.hdms-song-identity img{width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:50% 24%;border:2px solid rgba(240,201,120,.72);box-shadow:0 0 22px rgba(69,216,237,.18)}.hdms-song-identity>span{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:rgba(69,216,237,.12);font-size:30px}.hdms-song-provider{padding:7px 10px;border:1px solid rgba(240,201,120,.32);border-radius:18px;color:#f0c978;font-size:10px;white-space:nowrap}.hdms-song-provider.ready{color:#8ef0c3;border-color:rgba(142,240,195,.4)}.hdms-song-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:12px}.hdms-song-grid label{display:flex;flex-direction:column;gap:5px}.hdms-song-text{display:block;width:100%;min-width:0;box-sizing:border-box;padding:11px;border:1px solid rgba(137,183,213,.23);border-radius:10px;background:#091827;color:#eff8ff;font:13px/1.5 system-ui,sans-serif;resize:vertical}.hdms-song-text:focus{outline:2px solid rgba(69,216,237,.55);outline-offset:1px}.hdms-song-instruments{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px}.hdms-song-instruments label{display:flex;align-items:center;gap:6px;padding:8px;border:1px solid rgba(137,183,213,.14);border-radius:9px;background:rgba(4,16,27,.42)}.hdms-song-instruments [data-instrument-option][hidden]{display:none!important}.hdms-song-instruments input{accent-color:var(--hdms-accent)}.hdms-root button:disabled{opacity:.42;cursor:not-allowed}@media(max-width:900px){.hdms-shell{grid-template-columns:minmax(155px,175px) minmax(0,1fr);grid-template-areas:\"nav main\" \"context context\";grid-template-rows:minmax(0,1fr) auto;overflow:auto}.hdms-context{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;max-height:300px;overflow:auto}.hdms-context>section:last-of-type{grid-column:1/-1}.hdms-main{overflow:auto}.hdms-root .hdms-row>label{flex:1 1 135px}}@media(max-width:620px){.hdms-root{height:auto;min-height:100%;overflow:auto;padding:7px}.hdms-shell{display:flex;flex-direction:column;height:auto;min-height:0;overflow:visible}.hdms-nav,.hdms-main,.hdms-context{width:100%;max-width:none;min-width:0;flex:0 0 auto;align-self:stretch;overflow:visible}.hdms-nav{padding:9px}.hdms-tabs{flex-direction:row;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 5px}.hdms-tabs .hdms-btn{width:auto;flex:0 0 auto}.hdms-main{min-height:320px}.hdms-context{display:flex;flex-direction:column;max-height:none}.hdms-main-head{align-items:flex-start;flex-wrap:wrap}.hdms-title{font-size:16px}.hdms-main-head>div{min-width:0}#hdms-viz{width:34%;min-width:92px;height:38px}}@keyframes hdmsAvatarBreathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.018)}}@keyframes hdmsPhotoGlow{0%,100%{filter:brightness(1) saturate(1)}50%{filter:brightness(1.08) saturate(1.06)}}@keyframes hdmsAvatarRing{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.hdms-root *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}" +
      '</style>' +
      '<div class="hdms-shell" data-hdms-shell>' +
        '<aside class="hdms-nav" data-hdms-area="navigation" aria-label="Musikstudio-Navigation">' +
          '<div class="hdms-brand"><span class="hdms-brand-mark" aria-hidden="true">🎼</span><div class="hdms-brand-copy"><strong>HalDo Musik Studio</strong><span>PRO MAX · WORKSPACE</span></div></div>' +
          '<div class="hdms-rail-label">ARBEITSBEREICH</div>' +
          '<nav class="hdms-tabs" aria-label="Musikstudio-Arbeitsbereiche">' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="song">🎤 Song erstellen</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="sequencer">🎹 Sequencer</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="arrangement">🧩 Arrangement</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="piano">🎼 Piano Roll</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="mixer">🎚 Mixer</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="master">✨ Master & Export</button>' +
            '<button type="button" class="hdms-btn" aria-pressed="false" data-tab="audio">🎧 Audio-Dateien</button>' +
          '</nav>' +
          '<div class="hdms-nav-note">Ein Projekt · lokale Speicherung · deine Arbeitsbereiche bleiben im selben Fenster.</div>' +
        '</aside>' +
        '<main class="hdms-main" data-hdms-area="editor" aria-label="Aktiver Musikeditor">' +
          '<header class="hdms-main-head"><div><div class="hdms-title">Musik-Arbeitsfläche</div><div class="hdms-muted">Der ausgewählte Editor bleibt im Mittelpunkt.</div></div>' +
            '<canvas id="hdms-viz" width="900" height="52" aria-label="Audio-Visualizer"></canvas></header>' +
          '<section id="hdms-generation-banner" class="hdms-card" role="region" aria-label="KI-Songgenerierung" aria-live="polite" aria-atomic="true" hidden style="display:none">' +
            '<div class="hdms-row" style="align-items:center;justify-content:space-between;gap:12px">' +
              '<div id="hdms-generation-message" class="hdms-muted" style="flex:1;min-width:0">Song wird generiert …</div>' +
              '<button type="button" class="hdms-btn" id="hdms-generation-cancel" hidden disabled style="display:none">■ Generierung abbrechen</button>' +
            '</div>' +
          '</section>' +
          '<div id="hdms-panel" aria-label="Aktiver Editorinhalt"></div>' +
        '</main>' +
        '<aside class="hdms-context" data-hdms-area="context" aria-label="Projekt, Transport und Einstellungen">' +
          '<section><div class="hdms-context-title">PROJEKT</div>' +
            '<label>Projektname<input class="hdms-number" id="hdms-project-name" type="text" maxlength="80" value="'+esc(state.projectName)+'"></label>' +
            '<div class="hdms-row"><label>Tempo (BPM)<input class="hdms-number" id="hdms-bpm" type="number" min="40" max="240" value="'+state.bpm+'"></label>' +
              '<label>Takte<select class="hdms-number" id="hdms-bars"><option value="1">1</option><option value="2">2</option><option value="4">4</option><option value="8">8</option></select></label></div>' +
            '<div class="hdms-muted" id="hdms-save" role="status" aria-live="polite">● Automatisch gespeichert</div>' +
          '</section>' +
          '<section><div class="hdms-context-title">PROJEKTTRANSFER</div>' +
            '<div class="hdms-actions" data-hdms-transfer-actions><button type="button" class="hdms-btn" id="hdms-project-export">⬇ Projekt (JSON)</button>' +
              '<button type="button" class="hdms-btn" id="hdms-project-import-trigger">⬆ JSON laden</button>' +
              '<input id="hdms-project-file" type="file" accept=".json,application/json" hidden>' +
              '<button type="button" class="hdms-btn" id="hdms-portable-export">⬇ Projekt + Audio (ZIP)</button>' +
              '<button type="button" class="hdms-btn" id="hdms-portable-import-trigger">⬆ Projekt + Audio laden</button>' +
              '<button type="button" class="hdms-btn" id="hdms-portable-cancel" disabled hidden>■ ZIP-Abbrechen</button>' +
              '<input id="hdms-portable-file" type="file" accept=".haldo-music.zip,.zip,application/zip" hidden></div>' +
          '</section>' +
          '<section><div class="hdms-context-title">TRANSPORT</div>' +
            '<div class="hdms-actions" data-hdms-transport-actions><button type="button" class="hdms-btn active" id="hdms-play">▶ Wiedergabe</button>' +
              '<button type="button" class="hdms-btn" id="hdms-stop">■ Stop</button>' +
              '<button type="button" class="hdms-btn" id="hdms-clear">Leeren</button>' +
              '<button type="button" class="hdms-btn" id="hdms-demo">Groove erstellen</button></div>' +
            '<div class="hdms-status" id="hdms-status" aria-live="polite">Bereit. Audio startet erst nach deiner Wiedergabe-Aktion.</div>' +
          '</section>' +
        '</aside>' +
      '</div></div>';
    H.Win.open('🎼 HalDo Musik Studio Pro Max Professional',html,{w:1180,h:860});
    window.setTimeout(function(){
      var win;
      /* Locate this studio window by its unique root element. */
      var root=document.getElementById(rootId);
      if(!root)return;
      win=root.closest('.win-pro, .window, .window-pro');
      if(win){
        win.dataset.haldoAppId='music-studio';
        root.dataset.haldoAppId='music-studio';
        if(H.Experience&&typeof H.Experience.bindWindow==='function')H.Experience.bindWindow(win,'music-studio');
        if(H.PersonalPhotoLibrary&&typeof H.PersonalPhotoLibrary.sync==='function')H.PersonalPhotoLibrary.sync(win,'music-studio');
      }
      if(H.AppMenu&&typeof H.AppMenu.register==='function'){
        H.AppMenu.register('music-studio',[
          {id:'music-local-sketch',label:'Instrumental-Entwurf lokal bauen',category:'Erstellen',hint:'Erstellt vier editierbare Patterns und einen acht Takte langen Startentwurf; keine KI-Singstimme.',targetSelector:'#hdms-song-local',tabSelector:'[data-tab="song"]'},
          {id:'music-arrangement-add-bars',label:'Arrangement-Takte hinzufügen',category:'Arrangement',hint:'Erweitert die paginierte Pattern-Timeline in 8-Takt-Schritten bis zur tempoabhängigen 10-Minuten-Grenze.',targetSelector:'#hdms-arrangement-add-bars',tabSelector:'[data-tab="arrangement"]',isEnabled:function(){return state.arrangement.length<maxArrangementBarsForTempo(state.bpm);},disabledReason:'Die Timeline hat bei diesem Tempo bereits die 10-Minuten-Grenze erreicht.'},
          {id:'music-arrangement-remove-bars',label:'Letzte 8 leere Takte entfernen',category:'Arrangement',hint:'Entfernt nur vollständig leere End-Takte ohne Audio-Clips.',targetSelector:'#hdms-arrangement-remove-bars',tabSelector:'[data-tab="arrangement"]',isEnabled:function(){return arrangementTailIsEmpty();},disabledReason:'Die letzten 8 Takte müssen leer sein.'},
          {id:'music-ai-lyrics',label:'KI-Liedtext schreiben',category:'Erstellen',hint:'Nutzt nur einen verbundenen Lyrics-Dienst.',targetSelector:'#hdms-song-lyrics-generate',tabSelector:'[data-tab="song"]',isEnabled:function(){var api=getMusicService('generateLyrics'),status=api&&typeof api.getStatus==='function'?api.getStatus():null;return !!(api&&typeof api.generateLyrics==='function'&&(!status||status.lyricsReady!==false));},disabledReason:'Kein KI-Lyrics-Dienst per Healthcheck verbunden.'},
          {id:'music-ai-lm-load',label:'5Hz-Language-Model herunterladen & laden',category:'Erstellen',hint:'Initialisiert das ausgewählte ACE-Step-5Hz-Modell über die lokale HalDo-Bridge. Kein zweiter Generator wird gestartet.',targetSelector:'[data-music-ai-lm-load]',tabSelector:'[data-tab="song"]',isEnabled:function(){var services=window.HalDoServices||{},api=services.musicLocal,status=api&&typeof api.getStatus==='function'?api.getStatus():null;return !!(api&&typeof api.loadLanguageModel==='function'&&status&&status.checked&&status.audioReady&&!(status.llmReady&&status.loadedLmModel));},disabledReason:'Zuerst die lokale Verbindung prüfen und das DiT-Audiomodell laden. Ein bereits bestätigtes 5Hz-Modell muss nicht erneut geladen werden.'},
          {id:'music-ai-audio',label:'KI-Song-Audio generieren',category:'Erstellen',hint:'Prüft das geladene DiT-Modell und je nach Songmodus auch das optionale 5Hz-Language-Model.',targetSelector:'#hdms-song-generate',tabSelector:'[data-tab="song"]',isEnabled:function(){var api=getMusicService('generateSong'),status=api&&typeof api.getStatus==='function'?api.getStatus():null;return canGenerateSongAudio(api,state.songDraft||cleanSongDraft(null),status);},disabledReason:'Der gewählte Songmodus benötigt ein geladenes DiT-Modell und gegebenenfalls das 5Hz-Language-Model. Eigene Lyrics oder Instrumental umgehen die 5Hz-Abhängigkeit.'},
          {id:'music-play',label:'Wiedergabe starten oder pausieren',category:'Wiedergabe',targetSelector:'#hdms-play'},
          {id:'music-stop',label:'Wiedergabe stoppen',category:'Wiedergabe',targetSelector:'#hdms-stop'},
          {id:'music-export-json',label:'Projekt als JSON exportieren',category:'Import & Export',targetSelector:'#hdms-project-export'},
          {id:'music-export-zip',label:'Projekt und Audio als ZIP exportieren',category:'Import & Export',targetSelector:'#hdms-portable-export'},
          {id:'music-import-audio',label:'Audio-Datei importieren',category:'Import & Export',targetSelector:'#hdms-audio-import-trigger',tabSelector:'[data-tab="audio"]'},
          {id:'music-export-wav',label:'WAV-Mixdown exportieren',category:'Import & Export',targetSelector:'#hdms-export',tabSelector:'[data-tab="master"]'},
          {id:'music-export-midi',label:'MIDI exportieren',category:'Import & Export',targetSelector:'#hdms-midi-export',tabSelector:'[data-tab="master"]'},
          {id:'music-microphone',label:'Mikrofonaufnahme starten',category:'Aufnahme',targetSelector:'#hdms-mic-record',tabSelector:'[data-tab="audio"]',isEnabled:function(){return !!(navigator.mediaDevices&&typeof navigator.mediaDevices.getUserMedia==='function'&&window.MediaRecorder);},disabledReason:'Mikrofonaufnahme wird von diesem Browser oder Kontext nicht unterstützt.'}
        ]);
      }
      var panel=root.querySelector('#hdms-panel'),status=root.querySelector('#hdms-status'),playBtn=root.querySelector('#hdms-play');
      root.querySelector('#hdms-bars').value=String(state.bars);
      var tab=state.selected==='song'?'song':'sequencer',arrangementPage=0,audio=null,graph=null,playing=false,generatedSongPerforming=false,step=0,timer=null,raf=0,observer=null,closed=false,lastSaveError='',activeZipTask=null,mediaDbPromise=null,previewContext=null,previewSource=null,previewToken=0,audioClipBuffers={},lyricsGenerationController=null,audioGenerationController=null,lyricsProductionTask=null,audioProductionTask=null;var mediaRecorder=null,recordingStream=null,recordingChunks=[],recordingStarting=false,recordingToken=0,recordingBytes=0,recordingGuardTimer=null;
      function syncActivePattern(){
        if(!Array.isArray(state.patterns))state.patterns=[];
        var active=state.patterns.find(function(p){return p.id===state.activePatternId;});
        if(!active){active={id:makePatternId(),name:'Pattern '+(state.patterns.length+1)};state.patterns.push(active);state.activePatternId=active.id;}
        active.tracks=clone(state.tracks);active.pianoNotes=clone(state.pianoNotes);
      }
      function persistProjectState(value){
        if(H.Store&&typeof H.Store.setOrThrow==='function')return H.Store.setOrThrow(KEY,value);
        var stored=H.Store.set(KEY,value);
        if(stored===false)throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
        return true;
      }
      function isWindowActive(){
        return !closed && !!(win && win.isConnected && root && root.isConnected);
      }
      function arrangementTailIsEmpty(){
        if(!Array.isArray(state.arrangement)||state.arrangement.length<=MIN_ARRANGEMENT_BARS)return false;
        var tailStart=state.arrangement.length-ARRANGEMENT_BAR_STEP;
        return !state.arrangement.slice(tailStart).some(Boolean)&&!state.audioClips.some(function(clip){return clip.bar>=tailStart;});
      }
      function refreshArrangementTempoUi(){
        if(tab!=='arrangement'||!isWindowActive())return;
        var tempoBarLimit=maxArrangementBarsForTempo(state.bpm);
        var addCount=Math.max(0,Math.min(ARRANGEMENT_BAR_STEP,tempoBarLimit-state.arrangement.length));
        var durationOverLimit=getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05;
        var lengthLabel=root.querySelector('#hdms-arrangement-length');
        if(lengthLabel)lengthLabel.textContent=state.arrangement.length+' / '+tempoBarLimit+' Takte bei '+state.bpm+' BPM';
        var addButton=root.querySelector('#hdms-arrangement-add-bars');
        if(addButton){
          addButton.textContent='＋ '+addCount+' Takte hinzufügen';
          addButton.disabled=addCount<=0||durationOverLimit;
        }
        var removeButton=root.querySelector('#hdms-arrangement-remove-bars');
        if(removeButton)removeButton.disabled=!arrangementTailIsEmpty();
      }
      function save(){
        if(!isWindowActive())return false;
        syncActivePattern();
        try{
          persistProjectState(state);
          lastSaveError='';
          var el=root.querySelector('#hdms-save');if(el)el.textContent='● Gespeichert';
          return true;
        }catch(error){
          lastSaveError=String(error&&error.message||error);
          var el=root.querySelector('#hdms-save');if(el)el.textContent='⚠ Nicht gespeichert';
          say('Änderung nicht dauerhaft gespeichert.');
          return false;
        }
      }
      function switchPattern(id){
        syncActivePattern();
        var target=state.patterns.find(function(p){return p.id===id;});if(!target)return;
        var data=cleanPatternData(target);state.tracks=data.tracks;state.pianoNotes=data.pianoNotes;state.activePatternId=target.id;
        save();render();bind();say('Aktiv: '+target.name);
      }
      function createPattern(duplicate){
        if(state.patterns.length>=32){say('Maximal 32 Patterns pro Projekt.');return;}
        syncActivePattern();
        var source=state.patterns.find(function(p){return p.id===state.activePatternId;});
        var data=duplicate&&source?cleanPatternData(source):cleanPatternData(null);
        var item={id:makePatternId(),name:'Pattern '+(state.patterns.length+1),tracks:data.tracks,pianoNotes:data.pianoNotes};
        state.patterns.push(item);state.activePatternId=item.id;state.tracks=clone(item.tracks);state.pianoNotes=clone(item.pianoNotes);
        save();render();bind();say(duplicate?'Pattern dupliziert.':'Neues leeres Pattern erstellt.');
      }
      function deletePattern(){
        if(state.patterns.length<=1){say('Mindestens ein Pattern muss im Projekt bleiben.');return;}
        var index=state.patterns.findIndex(function(p){return p.id===state.activePatternId;});
        if(index<0)return;
        var removed=state.patterns.splice(index,1)[0],next=state.patterns[Math.max(0,index-1)];
        state.arrangement=state.arrangement.map(function(id){return id===removed.id?null:id;});
        if(!state.arrangement.some(Boolean))state.arrangement[0]=next.id;
        state.activePatternId=next.id;var data=cleanPatternData(next);state.tracks=data.tracks;state.pianoNotes=data.pianoNotes;
        save();render();bind();say(removed.name+' wurde gelöscht.');
      }
      function renamePattern(){
        var field=root.querySelector('#hdms-pattern-name'),active=state.patterns.find(function(p){return p.id===state.activePatternId;});
        if(!field||!active)return;
        active.name=String(field.value||'').trim().slice(0,48)||active.name;field.value=active.name;
        save();render();bind();say('Pattern umbenannt.');
      }
      function say(msg){
        // Re-rendering replaces the panel's status node. Resolve it at the
        // moment of each message instead of retaining a detached DOM reference.
        var target=root.querySelector('#hdms-status');
        if(!target)return;
        var saveFailure=lastSaveError?'Speichern fehlgeschlagen: '+lastSaveError:'';
        // Keep the action-specific failure visible as well as the persistence cause.
        target.textContent=saveFailure&&!String(msg).includes(lastSaveError)?saveFailure+' · '+msg:msg;
      }
      function setZipTask(task){
        activeZipTask=task;
        var cancelButton=root.querySelector('#hdms-portable-cancel');
        var exportButton=root.querySelector('#hdms-portable-export');
        var importButton=root.querySelector('#hdms-portable-import-trigger');
        if(cancelButton){cancelButton.hidden=false;cancelButton.disabled=false;}
        if(exportButton)exportButton.disabled=true;
        if(importButton)importButton.disabled=true;
      }
      function clearZipTask(task){
        if(task!==activeZipTask)return;
        activeZipTask=null;
        var cancelButton=root.querySelector('#hdms-portable-cancel');
        var exportButton=root.querySelector('#hdms-portable-export');
        var importButton=root.querySelector('#hdms-portable-import-trigger');
        if(cancelButton){cancelButton.disabled=true;cancelButton.hidden=true;}
        if(exportButton)exportButton.disabled=false;
        if(importButton)importButton.disabled=false;
      }
      function cancelActiveZipTask(){
        if(!activeZipTask||typeof activeZipTask.cancel!=='function')return;
        var cancelButton=root.querySelector('#hdms-portable-cancel');
        if(cancelButton)cancelButton.disabled=true;
        say('ZIP-Abbruch angefordert. Temporäre Dateien werden sicher aufgeräumt…');
        activeZipTask.cancel();
      }
      function zipProgressLabel(progress,kind){
        if(!progress)return 'ZIP-Verarbeitung läuft…';
        if(progress.phase==='export-media')return 'ZIP-Export: Audio-Datei '+progress.current+'/'+progress.total+' ('+progress.label+')';
        if(progress.phase==='import-media')return 'ZIP-Import: Audio-Datei '+progress.current+'/'+progress.total+' ('+progress.label+') wird geprüft…';
        return kind==='export'?'ZIP-Export: '+(progress.label||'Projektdatei wird geschrieben…'):'ZIP-Import: '+(progress.label||'Projektdatei wird geprüft…');
      }
      function openMediaDb(){
        if(mediaDbPromise)return mediaDbPromise;
        mediaDbPromise=new Promise(function(resolve,reject){
          if(!window.indexedDB){reject(new Error('IndexedDB ist in diesem Browser nicht verfügbar.'));return;}
          var request;
          try{request=window.indexedDB.open('haldo_music_media_v1',1);}catch(e){reject(e);return;}
          request.onupgradeneeded=function(){var db=request.result;if(!db.objectStoreNames.contains('assets'))db.createObjectStore('assets',{keyPath:'id'});};
          request.onsuccess=function(){resolve(request.result);};
          request.onerror=function(){reject(request.error||new Error('Audiospeicher konnte nicht geöffnet werden.'));};
          request.onblocked=function(){reject(new Error('Audiospeicher ist durch einen anderen Tab blockiert.'));};
        });
        return mediaDbPromise;
      }
      function mediaRequest(mode,operation){
        return openMediaDb().then(function(db){return new Promise(function(resolve,reject){
          var tx=db.transaction(['assets'],mode),store=tx.objectStore('assets'),request,result;
          try{request=operation(store);}catch(e){reject(e);return;}
          if(request){request.onsuccess=function(){result=request.result;};request.onerror=function(){reject(request.error||new Error('Audiozugriff fehlgeschlagen.'));};}
          tx.oncomplete=function(){resolve(result);};
          tx.onerror=function(){reject(tx.error||new Error('Audiospeicher-Transaktion fehlgeschlagen.'));};
          tx.onabort=function(){reject(tx.error||new Error('Audiospeicher-Transaktion abgebrochen.'));};
        });});
      }
      function mediaAddBatch(records){
        return openMediaDb().then(function(db){return new Promise(function(resolve,reject){
          var tx,store,settled=false;
          function finish(error){
            if(settled)return;settled=true;
            if(error)reject(error);else resolve(true);
          }
          try{
            tx=db.transaction(['assets'],'readwrite');store=tx.objectStore('assets');
            tx.oncomplete=function(){finish();};
            tx.onerror=function(){finish(tx.error||new Error('Audio-Import-Transaktion fehlgeschlagen.'));};
            tx.onabort=function(){finish(tx.error||new Error('Audio-Import-Transaktion wurde abgebrochen.'));};
            records.forEach(function(record){store.add(record);});
          }catch(e){
            try{if(tx)tx.abort();}catch(ignore){}
            finish(e);
          }
        });});
      }
      function mediaDeleteBatch(ids){
        if(!ids.length)return Promise.resolve(true);
        return openMediaDb().then(function(db){return new Promise(function(resolve,reject){
          var tx,store,settled=false;
          function finish(error){
            if(settled)return;settled=true;
            if(error)reject(error);else resolve(true);
          }
          try{
            tx=db.transaction(['assets'],'readwrite');store=tx.objectStore('assets');
            tx.oncomplete=function(){finish();};
            tx.onerror=function(){finish(tx.error||new Error('Rollback der Audio-Dateien fehlgeschlagen.'));};
            tx.onabort=function(){finish(tx.error||new Error('Rollback der Audio-Dateien wurde abgebrochen.'));};
            ids.forEach(function(id){store.delete(id);});
          }catch(e){
            try{if(tx)tx.abort();}catch(ignore){}
            finish(e);
          }
        });});
      }
      function mediaToArrayBuffer(data){
        if(data instanceof Blob)return data.arrayBuffer();
        if(data instanceof ArrayBuffer)return Promise.resolve(data.slice(0));
        if(ArrayBuffer.isView(data))return Promise.resolve(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
        return Promise.reject(new Error('Gespeicherte Audio-Daten haben ein unbekanntes Format.'));
      }
      function addAudioClip(assetId,preferredBar){
        if(!isWindowActive())return false;
        var asset=state.audioAssets.find(function(a){return a.id===assetId;});
        if(!asset){say('Audiodatei nicht gefunden.');return false;}
        if(state.audioClips.length>=64){say('Maximal 64 Audio-Clips pro Projekt.');return false;}
        var used=state.audioClips.map(function(c){return c.bar;}),bar=0,tempoBarLimit=maxArrangementBarsForTempo(state.bpm);
        if(Number.isInteger(preferredBar))bar=Math.max(0,Math.min(tempoBarLimit-1,preferredBar));
        else{while(bar<Math.min(state.arrangement.length,tempoBarLimit)&&used.indexOf(bar)>=0)bar++;if(bar>=state.arrangement.length&&bar<tempoBarLimit)bar=state.arrangement.length;}
        if(bar>=tempoBarLimit){say('Bei diesem Tempo ist die 10-Minuten-Timeline ausgeschöpft. Bitte entferne Takte oder verschiebe vorhandene Clips.');return false;}
        var previousArrangement=state.arrangement.slice();
        state.arrangement=ensureArrangementCapacity(state.arrangement,bar);
        var clip={id:'clip-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),assetId:assetId,bar:bar,gain:.8,pan:0,trimStart:0,trimEnd:Math.max(.01,Number(asset.duration)||.01)};
        state.audioClips.push(clip);
        if(getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05){
          state.audioClips.pop();
          state.arrangement=previousArrangement;
          say('Dieser Audio-Clip würde den Arrangement-Mix über die 10-Minuten-Grenze verlängern. Füge ihn früher ein oder kürze ihn zuerst.');
          return false;
        }
        if(!save()){
          state.audioClips=state.audioClips.filter(function(item){return item.id!==clip.id;});
          state.arrangement=previousArrangement;
          say('Audio-Clip konnte nicht dauerhaft gespeichert werden. Der Clip wurde zurückgenommen.');
          return false;
        }
        render();bind();say(asset.name+' wurde in Takt '+(bar+1)+' eingefügt.');
        return true;
      }
      function removeAudioClip(clipId){var previous=state.audioClips.slice();state.audioClips=state.audioClips.filter(function(c){return c.id!==clipId;});if(!save()){state.audioClips=previous;say('Audio-Clip konnte nicht dauerhaft entfernt werden. Der bisherige Arrangement-Zustand bleibt erhalten.');return false;}render();bind();say('Audio-Clip aus dem Arrangement entfernt.');return true;}
      function stopAssetPreview(){
        previewToken++;var source=previewSource,ctx=previewContext;previewSource=null;previewContext=null;
        if(source){source.onended=null;try{source.stop();}catch(e){}}
        if(ctx){try{ctx.close();}catch(e){}}
      }
      async function playAsset(id){
        stopAssetPreview();var token=previewToken;
        try{
          var record=await mediaRequest('readonly',function(store){return store.get(id);});
          if(!record||!record.data)throw new Error('Audiodatei fehlt im lokalen Speicher. Bitte erneut importieren.');
          var AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Web Audio wird nicht unterstützt.');
          var ctx=new AC();previewContext=ctx;var decoded=await ctx.decodeAudioData(await mediaToArrayBuffer(record.data));
          if(token!==previewToken||closed){try{ctx.close();}catch(e){}return;}
          var source=ctx.createBufferSource();source.buffer=decoded;source.connect(ctx.destination);previewSource=source;
          source.onended=function(){if(previewSource===source){previewSource=null;previewContext=null;try{ctx.close();}catch(e){}}};
          if(ctx.state==='suspended')await ctx.resume();source.start(0);
          say('Wiedergabe: '+record.name+' · '+decoded.duration.toFixed(1)+' s');
        }catch(e){say('Audio-Wiedergabe fehlgeschlagen: '+e.message);}
      }
      async function downloadAudioAsset(id){
        try{
          var record=await mediaRequest('readonly',function(store){return store.get(id);});
          if(!record||!record.data)throw new Error('Originaldatei fehlt im lokalen Audiospeicher.');
          var blob=record.data instanceof Blob?record.data:new Blob([await mediaToArrayBuffer(record.data)],{type:record.type||'audio/mpeg'});
          if(blob.size!==Number(record.size))throw new Error('Die gespeicherte Originaldatei hat eine abweichende Größe.');
          download(record.name,blob);
          say('Original-Audio zum Download bereitgestellt: '+record.name);
        }catch(error){say('Original-Audio konnte nicht exportiert werden: '+String(error&&error.message||error));}
      }
      async function importAudioFile(file,options){
        options=options||{};
        if(!file)return;
        if(options.addToArrangement&&state.audioClips.length>=64){
          say('Maximal 64 Audio-Clips pro Projekt. Generierter Song wurde nicht importiert.');
          return;
        }
        var allowed=/\.(wav|mp3|m4a|aac|ogg|oga|opus|flac|webm)$/i.test(file.name||'');
        if(!(String(file.type||'').toLowerCase().startsWith('audio/')||allowed)){say('Nicht unterstütztes Audioformat. Bitte WAV, MP3, M4A, AAC, OGG, OPUS oder FLAC wählen.');return;}
        if(file.size<44){say('Die Audiodatei ist leer oder beschädigt.');return;}
        if(file.size>MAX_AUDIO_ASSET_BYTES){say('Audiodatei zu groß: maximal 20 MiB pro Import.');return;}
        var decodeCtx=null,assetId=null,mediaStored=false;
        try{
          if(!isWindowActive())return;
          say('Audiodatei wird geprüft und decodiert…');
          var bytes=await file.arrayBuffer();
          if(!isWindowActive())return;
          var AC=window.AudioContext||window.webkitAudioContext;
          if(!AC)throw new Error('Web Audio wird nicht unterstützt.');
          decodeCtx=new AC();var decoded=await decodeCtx.decodeAudioData(bytes.slice(0));
          if(!isWindowActive())return;
          if(!Number.isFinite(decoded.duration)||decoded.duration<=0||decoded.duration>MAX_SONG_DURATION_SECONDS)throw new Error('Audiodauer muss zwischen 0 und 600 Sekunden (10 Minuten) liegen.');

          assetId='audio-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
          var record={id:assetId,name:String(file.name||'Audio').slice(0,180),type:String(file.type||'application/octet-stream').slice(0,100),size:file.size,duration:decoded.duration,channels:decoded.numberOfChannels,sampleRate:decoded.sampleRate,createdAt:new Date().toISOString(),data:bytes};
          await mediaRequest('readwrite',function(store){return store.put(record);});
          mediaStored=true;
          // The MutationObserver is asynchronous. Check the owning DOM node directly
          // after IndexedDB commits so a just-closed window cannot persist a stale project.
          if(!isWindowActive())throw new Error('Das Studiofenster wurde während der Audio-Speicherung geschlossen.');
          state.audioAssets.push({id:assetId,name:record.name,type:record.type,size:record.size,duration:record.duration,channels:record.channels,sampleRate:record.sampleRate});
          if(options.addToArrangement){
            if(!addAudioClip(assetId,options.arrangementBar))throw new Error('Der generierte Song konnte nicht dauerhaft im Arrangement gespeichert werden.');
          }else{
            if(!save())throw new Error('Die Audiodatei konnte nicht dauerhaft im Musikprojekt gespeichert werden.');
            render();bind();say('Audio importiert und lokal gespeichert: '+record.name+' · '+record.duration.toFixed(1)+' s');
          }
          return assetId;
        }catch(e){
          if(assetId){
            state.audioAssets=state.audioAssets.filter(function(asset){return asset.id!==assetId;});
            state.audioClips=state.audioClips.filter(function(clip){return clip.assetId!==assetId;});
          }
          if(mediaStored&&assetId){
            try{await mediaRequest('readwrite',function(store){return store.delete(assetId);});}
            catch(cleanupError){console.error('HalDo Music Studio: Audio-Rollback fehlgeschlagen.',cleanupError);}
          }
          if(assetId&&isWindowActive())save();
          if(isWindowActive())say('Audioimport fehlgeschlagen: '+(e&&e.name==='QuotaExceededError'?'Der Browserspeicher ist voll. ':'')+e.message);
        }finally{if(decodeCtx){try{await decodeCtx.close();}catch(e){}}}
      }
      function stopStreamTracks(stream){
        if(!stream||typeof stream.getTracks!=='function')return;
        stream.getTracks().forEach(function(track){try{track.stop();}catch(e){}});
      }
      function clearRecordingGuard(){
        if(recordingGuardTimer){clearTimeout(recordingGuardTimer);recordingGuardTimer=null;}
      }
      function updateMicrophoneUi(mode,message){
        var startButton=root.querySelector('#hdms-mic-record');
        var stopButton=root.querySelector('#hdms-mic-stop');
        var cancelButton=root.querySelector('#hdms-mic-cancel');
        var feedback=root.querySelector('#hdms-mic-status');
        if(startButton)startButton.disabled=mode==='starting'||mode==='recording'||mode==='stopping';
        if(stopButton)stopButton.disabled=mode!=='recording';
        if(cancelButton)cancelButton.disabled=mode!=='starting'&&mode!=='recording'&&mode!=='stopping';
        if(feedback&&message)feedback.textContent=message;
      }
      function cancelMicrophoneRecording(){
        recordingToken++;
        recordingStarting=false;recordingBytes=0;clearRecordingGuard();
        var active=mediaRecorder,stream=recordingStream;
        mediaRecorder=null;recordingStream=null;recordingChunks=[];
        if(active){
          active.ondataavailable=null;active.onstop=null;active.onerror=null;
          if(active.state!=='inactive'){try{active.stop();}catch(e){}}
        }
        stopStreamTracks(stream);
        updateMicrophoneUi('idle','Mikrofon ist aus. Nicht gespeicherte Aufnahme wurde verworfen.');
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','stopped',{detail:'Mikrofonaufnahme wurde verworfen; es wurde keine Datei gespeichert.'});
      }
      function stopMicrophoneRecording(discard){
        if(recordingStarting&&!mediaRecorder){
          if(discard){cancelMicrophoneRecording();return;}
          recordingToken++;recordingStarting=false;clearRecordingGuard();
          updateMicrophoneUi('idle','Mikrofonfreigabe abgebrochen.');
          return;
        }
        var active=mediaRecorder;
        if(!active)return;
        if(discard){cancelMicrophoneRecording();say('Mikrofonaufnahme verworfen.');return;}
        if(active.state==='inactive')return;
        updateMicrophoneUi('stopping','Aufnahme wird abgeschlossen und lokal gespeichert…');
        try{active.stop();}catch(error){
          cancelMicrophoneRecording();
          say('Mikrofonaufnahme konnte nicht beendet werden: '+String(error&&error.message||error));
        }
      }
      async function startMicrophoneRecording(){
        if(closed||recordingStarting||mediaRecorder&&mediaRecorder.state!=='inactive')return;
        if(!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!=='function'||typeof window.MediaRecorder!=='function'){
          updateMicrophoneUi('idle','Mikrofonaufnahme wird von diesem Browser oder Sicherheitskontext nicht unterstützt.');
          say('Mikrofonaufnahme nicht verfügbar. Verwende HTTPS oder localhost und einen Browser mit MediaRecorder.');
          return;
        }
        recordingStarting=true;recordingBytes=0;
        var token=++recordingToken,stream=null,active=null;
        updateMicrophoneUi('starting','Mikrofonberechtigung wird angefordert…');
        try{
          stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
          if(closed||token!==recordingToken){stopStreamTracks(stream);return;}
          var mimeCandidates=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
          var mimeType='';
          if(typeof MediaRecorder.isTypeSupported==='function'){
            mimeType=mimeCandidates.find(function(type){try{return MediaRecorder.isTypeSupported(type);}catch(e){return false;}})||'';
          }
          active=mimeType?new MediaRecorder(stream,{mimeType:mimeType,audioBitsPerSecond:192000}):new MediaRecorder(stream);
          recordingStream=stream;mediaRecorder=active;recordingChunks=[];
          active.ondataavailable=function(event){
            if(!event.data||event.data.size<=0||token!==recordingToken)return;
            recordingBytes+=event.data.size;
            if(recordingBytes>MAX_AUDIO_ASSET_BYTES){
              cancelMicrophoneRecording();
              say('Mikrofonaufnahme verworfen: Die lokale Audio-Grenze von 20 MiB wurde erreicht.');
              return;
            }
            recordingChunks.push(event.data);
          };
          active.onerror=function(event){
            if(token!==recordingToken)return;
            var error=event&&event.error;
            cancelMicrophoneRecording();
            say('Mikrofonaufnahme fehlgeschlagen: '+String(error&&error.message||'Audioaufnahme wurde vom Browser beendet.'));
            if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:String(error&&error.message||'Audioaufnahme wurde vom Browser beendet.')});
          };
          active.onstop=function(){
            var chunks=recordingChunks.slice(),blobType=active.mimeType||(chunks.find(function(chunk){return chunk.type;})||{}).type||'audio/webm';
            var recordingBlob=new Blob(chunks,{type:blobType});
            clearRecordingGuard();
            mediaRecorder=null;recordingStream=null;recordingChunks=[];recordingBytes=0;
            stopStreamTracks(stream);
            updateMicrophoneUi('idle','Aufnahme beendet. Audiodaten werden lokal geprüft und gespeichert…');
            if(closed||token!==recordingToken)return;
            if(recordingBlob.size<44){
              updateMicrophoneUi('idle','Die Aufnahme enthält zu wenige Audiodaten. Es wurde keine Datei gespeichert.');
              say('Mikrofonaufnahme leer oder zu kurz; bitte erneut aufnehmen.');
              if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:'Mikrofonaufnahme leer oder zu kurz.'});
              return;
            }
            var lower=String(recordingBlob.type||'').toLowerCase();
            var extension=lower.indexOf('ogg')>=0?'ogg':lower.indexOf('mp4')>=0?'m4a':lower.indexOf('wav')>=0?'wav':'webm';
            var stamp=new Date().toISOString().replace(/[:.]/g,'-');
            var file;
            try{file=new File([recordingBlob],'HalDo-Mikrofon-'+stamp+'.'+extension,{type:recordingBlob.type||'audio/'+extension,lastModified:Date.now()});}
            catch(error){updateMicrophoneUi('idle','Der Browser kann die Aufnahme nicht als lokale Audiodatei bereitstellen.');say('Aufnahme konnte nicht in die Audio-Bibliothek übernommen werden: '+error.message);if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:error.message});return;}
            importAudioFile(file).then(function(assetId){
              if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music',assetId?'recorded':'error',{detail:assetId?'Mikrofonaufnahme lokal in der Audio-Bibliothek gespeichert.':'Mikrofonaufnahme konnte nicht dauerhaft gespeichert werden.'});
            }).catch(function(error){
              if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:'Lokaler Audio-Import fehlgeschlagen: '+String(error&&error.message||error)});
            });
          };
          active.start(250);
          recordingStarting=false;
          updateMicrophoneUi('recording','Aufnahme läuft. Deine Mikrofonspur bleibt auf diesem Gerät.');
          say('Mikrofonaufnahme läuft. Mit „Aufnahme beenden“ wird sie lokal gespeichert.');
          if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','recording',{detail:'MediaRecorder · lokale Mikrofonspur'});
          // Stop automatically before the 600-second (10-minute) local audio import limit.
          recordingGuardTimer=setTimeout(function(){
            if(token!==recordingToken)return;
            say('Maximale Aufnahmelänge erreicht; die Aufnahme wird lokal abgeschlossen.');
            stopMicrophoneRecording(false);
          },598500);
        }catch(error){
          if(active){active.ondataavailable=null;active.onstop=null;active.onerror=null;}
          stopStreamTracks(stream);
          if(mediaRecorder===active)mediaRecorder=null;
          if(recordingStream===stream)recordingStream=null;
          recordingChunks=[];recordingBytes=0;recordingStarting=false;clearRecordingGuard();
          var reason=error&&error.name==='NotAllowedError'?'Mikrofonzugriff wurde nicht erlaubt.':error&&error.name==='NotFoundError'?'Kein Mikrofon gefunden.':error&&error.name==='NotReadableError'?'Das Mikrofon ist bereits belegt oder nicht lesbar.':'Mikrofonaufnahme konnte nicht gestartet werden: '+String(error&&error.message||error);
          if(token===recordingToken&&!closed){updateMicrophoneUi('idle',reason);say(reason);if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:reason});}
        }finally{
          if(token===recordingToken)recordingStarting=false;
        }
      }
      async function exportPortableProject(){
        var task=null;
        try{
          if(activeZipTask)throw new Error('Es läuft bereits eine ZIP-Verarbeitung.');
          if(!H.MusicProjectPortability||typeof H.MusicProjectPortability.exportProject!=='function')
            throw new Error('ZIP-Projekttransfer ist in dieser Sitzung nicht geladen.');
          if(closed)throw new Error('Das Studiofenster wurde geschlossen.');
          var payload={app:'HalDoMusicStudioPro',formatVersion:1,exportedAt:new Date().toISOString(),project:clone(state)};
          say('Vollständiges Projekt wird vorbereitet und Audio-Dateien werden geprüft…');
          task=H.MusicProjectPortability.exportProject(payload,function(id){
            return mediaRequest('readonly',function(store){return store.get(id);});
          },function(progress){say(zipProgressLabel(progress,'export'));});
          setZipTask(task);
          var result=await task;
          clearZipTask(task);
          if(closed)throw new Error('Das Studiofenster wurde während des Exports geschlossen.');
          download(safeFileName(state.projectName)+'.haldo-music.zip',result.archive);
          say('Vollständiges ZIP-Projekt exportiert · '+result.report.mediaCount+' Audio-Dateien · '+(result.report.mediaBytes/1024/1024).toFixed(1)+' MiB Audio.');
        }catch(e){
          if(e&&e.name==='AbortError')say('ZIP-Export abgebrochen. Es wurde keine ZIP-Datei bereitgestellt.');
          else say('ZIP-Projekt-Export fehlgeschlagen: '+(e&&e.name==='QuotaExceededError'?'Browserspeicher ist voll. ':'')+e.message);
        }finally{
          clearZipTask(task);
        }
      }
      async function importPortableProjectFile(file){
        if(!file)return;
        if(closed)return;
        var decodeCtx=null,addedIds=[],incoming,previousState,task=null;
        try{
          if(!H.MusicProjectPortability||typeof H.MusicProjectPortability.importProject!=='function')
            throw new Error('ZIP-Projekttransfer ist in dieser Sitzung nicht geladen.');
          if(activeZipTask)throw new Error('Es läuft bereits eine ZIP-Verarbeitung.');
          say('ZIP-Archiv wird geprüft: Manifest, Dateipfade, Größen und Prüfsummen…');
          task=H.MusicProjectPortability.importProject(file,function(progress){say(zipProgressLabel(progress,'import'));});
          setZipTask(task);
          var imported=await task;
          clearZipTask(task);
          if(closed)throw new Error('Das Studiofenster wurde während des Imports geschlossen.');
          if(!imported||!imported.projectPayload||!Array.isArray(imported.assets))
            throw new Error('ZIP-Import lieferte keine vollständigen Projektdaten.');
          incoming=load(imported.projectPayload.project);
          if(incoming.audioAssets.length!==imported.assets.length)
            throw new Error('Die Zahl der Projekt-Audio-Dateien stimmt nicht mit den ZIP-Inhalten überein.');

          var importedById=new Map();
          imported.assets.forEach(function(asset){
            if(importedById.has(asset.id))throw new Error('Doppelte Audio-ID im ZIP-Import.');
            importedById.set(asset.id,asset);
          });
          var idMap={},records=[];
          incoming.audioAssets.forEach(function(meta){
            var original=importedById.get(meta.id);
            if(!original||!(original.blob instanceof Blob)||original.blob.size!==meta.size)
              throw new Error('Audio-Datei fehlt oder hat eine falsche Größe: '+meta.name);
            var newId='audio-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
            idMap[meta.id]=newId;
            meta.id=newId;
            records.push({
              id:newId,name:original.name,type:original.type,size:original.size,
              duration:original.duration,channels:original.channels,sampleRate:original.sampleRate,
              createdAt:new Date().toISOString(),data:original.blob
            });
          });
          incoming.audioClips.forEach(function(clip){
            if(!idMap[clip.assetId])throw new Error('Ein Audio-Clip verweist auf eine unbekannte Audio-Datei.');
            clip.assetId=idMap[clip.assetId];
          });

          // Decode every restored asset before writing anything to IndexedDB.
          // This checks the actual media bytes, not just the filename or MIME label.
          if(records.length){
            var AC=window.AudioContext||window.webkitAudioContext;
            if(!AC)throw new Error('Web Audio wird benötigt, um importierte Audiodateien zu prüfen.');
            decodeCtx=new AC();
            for(var i=0;i<records.length;i++){
              var media=records[i],decoded=await decodeCtx.decodeAudioData(await mediaToArrayBuffer(media.data));
              if(!Number.isFinite(decoded.duration)||decoded.duration<=0||decoded.duration>MAX_SONG_DURATION_SECONDS)
                throw new Error('Audio-Dauer ist ungültig oder überschreitet 600 Sekunden (10 Minuten): '+media.name);
              if(Math.abs(decoded.duration-media.duration)>Math.max(.15,media.duration*.02))
                throw new Error('Audio-Dauer stimmt nicht mit dem Manifest überein: '+media.name);
              if(decoded.numberOfChannels!==media.channels)
                throw new Error('Audio-Kanalanzahl stimmt nicht mit dem Manifest überein: '+media.name);
              if(decoded.sampleRate!==media.sampleRate)
                throw new Error('Audio-Samplerate stimmt nicht mit dem Manifest überein: '+media.name);
            }
          }
          if(decodeCtx){try{await decodeCtx.close();}catch(e){}decodeCtx=null;}
          if(closed)throw new Error('Das Studiofenster wurde vor dem Speichern geschlossen.');

          // Commit protocol: first add all binaries atomically to IndexedDB, then
          // persist the new project state. If H.Store rejects, delete all staged IDs
          // and leave the previous project object untouched.
          addedIds=records.map(function(record){return record.id;});
          if(records.length)await mediaAddBatch(records);
          previousState=clone(state);
          stopAssetPreview();
          stop();
          try{
            incoming.selected='sequencer';
            syncImportedPattern(incoming);
            persistProjectState(incoming);
          }catch(storeError){
            try{
              if(addedIds.length)await mediaDeleteBatch(addedIds);
            }catch(rollbackError){
              throw new Error('Projekt wurde nicht übernommen. IndexedDB-Rollback fehlgeschlagen: '+rollbackError.message);
            }
            addedIds=[];
            throw new Error('Projekt wurde nicht übernommen; der bisherige Projektstand blieb erhalten: '+storeError.message);
          }

          Object.keys(state).forEach(function(key){delete state[key];});
          Object.keys(incoming).forEach(function(key){state[key]=incoming[key];});
          audioClipBuffers={};
          tab='sequencer';
          root.querySelector('#hdms-bpm').value=String(state.bpm);
          root.querySelector('#hdms-bars').value=String(state.bars);
          root.querySelector('#hdms-project-name').value=state.projectName;
          render();bind();
          say('Vollständiges Projekt „'+state.projectName+'“ geladen · '+records.length+' Audio-Dateien sicher wiederhergestellt.');
        }catch(e){
          if(e&&e.name==='AbortError'){
            say('ZIP-Import abgebrochen. Der bisherige Projektstand blieb unverändert.');
          }else{
            var importErrorMessage=e&&e.name==='QuotaExceededError'
              ?'Der Browserspeicher ist voll (QuotaExceededError). Der bisherige Projektstand blieb erhalten.'
              :String(e&&e.message||e);
            say('ZIP-Projekt-Import abgebrochen: '+importErrorMessage);
          }
        }finally{
          clearZipTask(task);
          if(decodeCtx){try{await decodeCtx.close();}catch(e){}}
        }
      }
      function syncImportedPattern(importedState){
        if(!Array.isArray(importedState.patterns))importedState.patterns=[];
        var active=importedState.patterns.find(function(pattern){return pattern.id===importedState.activePatternId;});
        if(!active){
          active={id:makePatternId(),name:'Pattern 1'};
          importedState.patterns.push(active);importedState.activePatternId=active.id;
        }
        active.tracks=clone(importedState.tracks);
        active.pianoNotes=clone(importedState.pianoNotes);
      }
      function safeFileName(name){return String(name||'HalDo-Projekt').replace(/[^\w\-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'HalDo-Projekt';}
      function exportProject(){
        try{
          var payload={app:'HalDoMusicStudioPro',formatVersion:1,exportedAt:new Date().toISOString(),project:clone(state)};
          download(safeFileName(state.projectName)+'.haldo-music.json',new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
          say('Projektdatei wurde exportiert.');
        }catch(e){say('Projekt-Export fehlgeschlagen: '+e.message);}
      }
      function importProjectFile(file){
        if(!file)return;
        if(file.size>2*1024*1024){say('Die Projektdatei ist zu groß (maximal 2 MB).');return;}
        var reader=new FileReader();
        reader.onerror=function(){say('Die Projektdatei konnte nicht gelesen werden.');};
        reader.onload=function(){
          try{
            var payload=JSON.parse(String(reader.result||''));
            if(!payload||payload.app!=='HalDoMusicStudioPro'||payload.formatVersion!==1||!payload.project||typeof payload.project!=='object')throw new Error('Unbekanntes oder nicht unterstütztes HalDo-Projektformat.');
            var incoming=load(payload.project);
            try{persistProjectState(incoming);}
            catch(storageError){lastSaveError=String(storageError&&storageError.message||storageError);say('Projektimport abgebrochen; der bisherige Projektstand blieb erhalten.');return;}
            Object.keys(state).forEach(function(k){delete state[k];});
            Object.keys(incoming).forEach(function(k){state[k]=incoming[k];});
            lastSaveError='';
            root.querySelector('#hdms-bpm').value=String(state.bpm);
            root.querySelector('#hdms-bars').value=String(state.bars);
            root.querySelector('#hdms-project-name').value=state.projectName;
            tab='sequencer';state.selected=tab;render();bind();
            say('Projekt „'+state.projectName+'“ wurde geladen.');
          }catch(e){say('Import abgebrochen: '+e.message);}
        };
        reader.readAsText(file);
      }

      function activeTracks(trackState){var tracks=trackState||state.tracks;var anySolo=TRACKS.some(function(t){return tracks[t.id].solo;});return TRACKS.filter(function(t){var x=tracks[t.id];return !x.mute&&(!anySolo||x.solo);});}
      function render(){
        root.querySelectorAll('[data-tab]').forEach(function(b){var selected=b.dataset.tab===tab;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
        var out='';
        if(tab==='song'){
          var songFieldId=function(field){return root.id+'-song-'+field;};
          var songPromptId=songFieldId('prompt'),songLyricsId=songFieldId('lyrics');
          var draft=cleanSongDraft(state.songDraft),musicApi=getMusicService('generateSong'),lyricsApi=getMusicService('generateLyrics');
          var musicStatus=musicApi&&typeof musicApi.getStatus==='function'?musicApi.getStatus():null;
          var lyricsStatus=lyricsApi&&typeof lyricsApi.getStatus==='function'?lyricsApi.getStatus():null;
          var lyricsReady=typeof lyricsApi?.generateLyrics==='function'&&(!lyricsStatus||lyricsStatus.lyricsReady!==false);
          var songReady=typeof musicApi?.generateSong==='function'&&(!musicStatus||musicStatus.audioReady!==false);
          var songCanGenerate=!audioGenerationController&&songReady&&canGenerateSongAudio(musicApi,draft,musicStatus);
          var songReadinessNote=songAudioReadinessMessage(musicApi,draft,musicStatus);
          var services=window.HalDoServices||{},localMusicBridge=services.musicLocal||null;
          var localMusicStatus=localMusicBridge&&typeof localMusicBridge.getStatus==='function'?localMusicBridge.getStatus():null;
          var localMusicUrl=localMusicBridge&&typeof localMusicBridge.getBaseUrl==='function'?localMusicBridge.getBaseUrl():'http://127.0.0.1:8787';
          var musicAiDiagChecked=!!(localMusicStatus&&localMusicStatus.checked);
          var musicAiDiagAce=localMusicStatus&&localMusicStatus.aceStep||null;
          var musicAiDiagBridgeText=!musicAiDiagChecked?'Noch nicht geprüft':localMusicStatus.code==='bridge_unreachable'?'Nicht erreichbar':'Erreichbar';
          var musicAiDiagAceText=!musicAiDiagChecked?'Noch nicht geprüft':musicAiDiagAce
            ?'Erreichbar'+(musicAiDiagAce.version?' · '+String(musicAiDiagAce.version):'')
            :'Nicht erreichbar';
          var musicAiDiagDitText='Noch nicht geprüft';
          if(musicAiDiagChecked){
            var ditStatus=String(musicAiDiagAce&&musicAiDiagAce.modelStatus||'');
            var ditName=String(musicAiDiagAce&&musicAiDiagAce.loadedModel||localMusicStatus.model||'').trim();
            musicAiDiagDitText=localMusicStatus.audioReady
              ?'Geladen'+(ditName?' · '+ditName:'')
              :ditStatus==='model_not_loaded'?'Vorhanden, aber noch nicht geladen'
                :ditStatus==='requested_model_unavailable'?'Konfiguriertes Modell fehlt in /v1/models'
                  :ditStatus==='no_models_available'?'Kein DiT-Modell verfügbar'
                    :ditStatus==='model_load_state_unavailable'?'Ladestatus kann nicht bestätigt werden'
                      :musicAiDiagAce?'Nicht bereit':'ACE-Step-API nicht erreichbar';
          }
          var musicAiDiagLmText=!musicAiDiagChecked?'Noch nicht geprüft'
            :localMusicStatus.llmReady
              ?'Geladen'+(localMusicStatus.loadedLmModel?' · '+String(localMusicStatus.loadedLmModel):'')
              :(localMusicStatus.availableLmModels&&localMusicStatus.availableLmModels.length
                ?'Verfügbar, aber noch nicht geladen'
                :'Nicht geladen · unten auswählbar und initialisierbar');
          var musicAiDiagLyricsText=!musicAiDiagChecked?'Noch nicht geprüft'
            :localMusicStatus.lyricsReady
              ?'Verbunden'+(localMusicStatus.lyricsModel?' · '+String(localMusicStatus.lyricsModel):'')
              :localMusicStatus.lyricsConfigured
                ?'Konfiguriert, aber Modell/Server nicht bereit'
                :'Optional · nicht eingerichtet';
          var photoLibrary=H.PersonalPhotoLibrary;
          var photo=photoLibrary&&typeof photoLibrary.getForApp==='function'?photoLibrary.getForApp('music-studio'):photoLibrary&&typeof photoLibrary.getAsset==='function'?photoLibrary.getAsset(state.artistPhotoId):null;
          var photos=photoLibrary&&typeof photoLibrary.list==='function'?photoLibrary.list():[];
          var artistProfile=cleanArtistProfile(state.artistProfile);
          out+='<div class="hdms-card hdms-song-hero"><div class="hdms-song-identity"><div class="hdms-song-avatar" aria-label="Persönlicher HalDo Künstler-Avatar">'+(photo?'<img class="hdms-song-avatar-photo" data-avatar-photo data-avatar-app="music-studio" src="'+esc(photo.src)+'" alt="'+esc(photo.alt||'HalDo persönliches Porträt')+'" loading="lazy">':'<span aria-hidden="true">🎼</span>')+'<span class="hdms-song-avatar-ring" aria-hidden="true"></span><span class="hdms-song-avatar-live" aria-hidden="true"></span></div><div class="hdms-song-identity-copy"><b>HalDo Song Studio · '+esc(artistProfile.name)+'</b><div class="hdms-muted">'+esc(artistProfile.tagline||'Deine Songideen und deine Produktion – alles im selben HalDo-Projekt.')+'</div><label class="hdms-photo-choice">Persönliches Porträt<select class="hdms-number" data-artist-photo>' + photos.map(function(item){return '<option value="'+esc(item.id)+'" '+(item.id===(photo?photo.id:state.artistPhotoId)?'selected':'')+'>'+esc(item.label)+'</option>';}).join('') + '</select></label><button class="hdms-btn" type="button" data-living-avatar-open '+(H.LivingAvatar&&typeof H.LivingAvatar.open==='function'?'':'disabled')+'>✧ Persönlichen Foto-Avatar öffnen</button></div></div><div class="hdms-song-provider '+(songReady?'ready':'')+'">'+(songReady?'ACE-Step Audio-KI verbunden':localMusicStatus&&localMusicStatus.checked?'Lokale KI geprüft · '+(localMusicStatus.lyricsReady?'Lyrics verfügbar':'Lyrics-Dienst fehlt'):'KI-Bridge noch nicht geprüft')+'</div></div>';

          if(localMusicBridge){
            out+='<div class="hdms-card hdms-ai-connection" data-music-ai-connection><div class="hdms-row" style="align-items:center;justify-content:space-between"><b>🎚 Lokale KI-Musikproduktion</b><span class="hdms-status '+(songReady?'ok':'')+'" data-music-ai-status>'+(localMusicStatus&&localMusicStatus.audioReady?'ACE-Step verbunden':localMusicStatus&&localMusicStatus.checked?'Nicht verbunden':'Noch nicht geprüft')+'</span></div><label class="hdms-label" for="'+esc(root.id)+'-music-ai-url">HalDo Music AI Bridge</label><input id="'+esc(root.id)+'-music-ai-url" class="hdms-number" type="url" data-music-ai-url value="'+esc(localMusicUrl)+'" spellcheck="false" autocomplete="url"><div class="hdms-actions"><button class="hdms-btn" type="button" data-music-ai-check>Verbindung prüfen</button></div><p class="hdms-muted" data-music-ai-detail>'+(localMusicStatus&&localMusicStatus.checked?esc(localMusicStatus.message||'Verbindung wurde geprüft.'):'Starte ACE-Step 1.5 und die lokale HalDo-Bridge auf deinem Rechner. Zugangsdaten bleiben dort; sie werden nicht im Browser gespeichert.')+'</p></div>';
            out+='<details class="hdms-card" data-music-ai-diagnostics><summary>🔎 Technische Systemdiagnose</summary><div class="hdms-muted" data-music-ai-diagnostics-body><p data-music-ai-diagnostics-row="bridge"><strong>HalDo Bridge:</strong> '+esc(musicAiDiagBridgeText)+'</p><p data-music-ai-diagnostics-row="ace-step"><strong>ACE-Step API:</strong> '+esc(musicAiDiagAceText)+'</p><p data-music-ai-diagnostics-row="dit"><strong>DiT-Audiomodell:</strong> '+esc(musicAiDiagDitText)+'</p><p data-music-ai-diagnostics-row="language-model"><strong>5Hz-Language-Model:</strong> '+esc(musicAiDiagLmText)+'</p><p data-music-ai-diagnostics-row="lyrics"><strong>Lyrics-Dienst:</strong> '+esc(musicAiDiagLyricsText)+'</p></div></details>';
            var cpuDitOnly=!!(localMusicStatus&&localMusicStatus.cpuDitOnly);
            var supportedLmModels=cpuDitOnly?[]:(localMusicStatus&&Array.isArray(localMusicStatus.supportedLmModels)?localMusicStatus.supportedLmModels:['acestep-5Hz-lm-0.6B','acestep-5Hz-lm-1.7B','acestep-5Hz-lm-4B']);
            var selectedLmModel=localMusicStatus&&localMusicStatus.loadedLmModel||localMusicStatus&&localMusicStatus.availableLmModels&&localMusicStatus.availableLmModels[0]||supportedLmModels[0]||'';
            var lmIsReady=!cpuDitOnly&&!!(localMusicStatus&&localMusicStatus.llmReady);
            var lmCanLoad=!cpuDitOnly&&!!(localMusicStatus&&localMusicStatus.checked&&localMusicStatus.audioReady&&supportedLmModels.length);
            var lmStatusText=cpuDitOnly
              ?'CPU-only-Modus aktiv: HalDo verwendet DiT-only. 5Hz-/Sample-Modi und deren Downloads sind in diesem Modus gesperrt. Verwende eigene Lyrics oder Instrumental.'
              :lmIsReady
                ?'Bereit: '+String(localMusicStatus.loadedLmModel||'5Hz-Language-Model')+'. Songideen ohne eigene Lyrics können jetzt den Sample-Modus verwenden.'
                :!localMusicStatus||!localMusicStatus.checked
                  ?'Prüfe zuerst die lokale Verbindung. Danach kannst du eines der unterstützten 5Hz-Modelle auswählen.'
                  :!localMusicStatus.audioReady
                    ?'Zuerst muss das ACE-Step-DiT-Audiomodell geladen sein.'
                    :'Das 5Hz-Language-Model ist noch nicht initialisiert. Beim Laden kann ACE-Step das ausgewählte Modell herunterladen.';
            out+='<div class="hdms-card" data-music-ai-lm-controls><b>🧠 ACE-Step 5Hz Language-Model</b><p class="hdms-muted">Dieses Zusatzmodell erzeugt Audio aus einer Songidee ohne eigenen Liedtext. Eigene Lyrics und Instrumentalstücke benötigen es nicht. Der Download und die Initialisierung laufen ausschließlich über deine lokale ACE-Step-Installation.</p><label class="hdms-label" for="'+esc(root.id)+'-music-ai-lm-model">Modellgröße</label><select class="hdms-number" id="'+esc(root.id)+'-music-ai-lm-model" data-music-ai-lm-model '+(cpuDitOnly?'disabled':'')+'>'+(cpuDitOnly?'<option value="">Im CPU-DiT-only-Modus deaktiviert</option>':supportedLmModels.map(function(name){return '<option value="'+esc(name)+'" '+(name===selectedLmModel?'selected':'')+'>'+esc(name.replace('acestep-5Hz-lm-',''))+'</option>';}).join(''))+'</select><div class="hdms-actions"><button class="hdms-btn" type="button" data-music-ai-lm-load '+(lmCanLoad&&(!lmIsReady||selectedLmModel!==localMusicStatus.loadedLmModel)?'':'disabled')+'>'+(lmIsReady&&selectedLmModel===localMusicStatus.loadedLmModel?'5Hz-Modell ist bereit':'5Hz-Modell herunterladen & laden')+'</button></div><p class="hdms-status" data-music-ai-lm-status role="status" aria-live="polite">'+esc(lmStatusText)+'</p><p class="hdms-muted">Die Modellgröße und die nötigen GPU-/RAM-Ressourcen hängen von deinem Rechner ab. Während des Ladens bleibt der Button gesperrt; Erfolg wird erst nach einem erneuten Bridge-Healthcheck bestätigt.</p></div>';
          }
          out+='<div class="hdms-card" data-artist-profile-editor><b>🎤 Bearbeitbares Künstlerprofil</b><p class="hdms-muted">Deine Künstleridentität wird zusammen mit diesem Musikprojekt gespeichert und beim Projekttransfer mitgenommen.</p><div class="hdms-song-grid"><label for="hdms-artist-profile-name">Künstlername<input id="hdms-artist-profile-name" class="hdms-number" type="text" maxlength="80" data-artist-profile-field="name" value="'+esc(artistProfile.name)+'"></label><label for="hdms-artist-profile-tagline">Künstler-Slogan<input id="hdms-artist-profile-tagline" class="hdms-number" type="text" maxlength="160" data-artist-profile-field="tagline" value="'+esc(artistProfile.tagline)+'" placeholder="Dein musikalisches Motto"></label><label for="hdms-artist-profile-avatar">HalDo-Avatar-Rolle<select id="hdms-artist-profile-avatar" class="hdms-number" data-artist-profile-field="avatarMode"><option value="ai" '+(artistProfile.avatarMode==='ai'?'selected':'')+'>HalDo AI · Mensch</option><option value="ki" '+(artistProfile.avatarMode==='ki'?'selected':'')+'>HalDo KI</option><option value="jarvis" '+(artistProfile.avatarMode==='jarvis'?'selected':'')+'>Jarvis</option><option value="cyborg" '+(artistProfile.avatarMode==='cyborg'?'selected':'')+'>Cyborg</option><option value="robot" '+(artistProfile.avatarMode==='robot'?'selected':'')+'>Roboter</option><option value="hologram" '+(artistProfile.avatarMode==='hologram'?'selected':'')+'>Hologramm</option></select></label><label for="hdms-artist-profile-bio" style="grid-column:1/-1">Biografie / Künstlerbeschreibung<textarea id="hdms-artist-profile-bio" class="hdms-song-text" rows="3" maxlength="1200" data-artist-profile-field="bio" placeholder="Beschreibe deine Musik, Einflüsse und deine künstlerische Geschichte.">'+esc(artistProfile.bio)+'</textarea></label></div><div class="hdms-status" data-artist-profile-status aria-live="polite">Name, Slogan, Biografie und Avatar-Rolle werden im Musikprojekt gespeichert.</div></div>';
          out+='<div class="hdms-card"><b>Bearbeitungsprofil</b><div class="hdms-muted">Wähle ein Musik-/Produktionsprofil als Startpunkt. Danach kannst du alle Werte ändern und deine eigene Konfiguration speichern.</div><div class="hdms-song-grid"><label>Profil auswählen<select class="hdms-number" data-song-field="profile"><option value="auto" '+(draft.profile==='auto'?'selected':'')+'>Automatisch / frei bearbeiten</option><option value="ezidi-fusion" '+(draft.profile==='ezidi-fusion'?'selected':'')+'>Êzîdî / Kurdish Fusion</option><option value="pop-vocal" '+(draft.profile==='pop-vocal'?'selected':'')+'>Pop / Vocal Song</option><option value="cinematic" '+(draft.profile==='cinematic'?'selected':'')+'>Cinematic / Orchestral</option><option value="electronic" '+(draft.profile==='electronic'?'selected':'')+'>Electronic / Club</option><option value="custom" '+(draft.profile==='custom'?'selected':'')+' '+(state.customSongProfile?'':'disabled')+'>Eigenes Profil'+(state.customSongProfile?' · '+esc(state.customSongProfile.name):' · noch nicht gespeichert')+'</option></select></label><label>Name des eigenen Profils<input class="hdms-number" maxlength="60" value="'+esc(state.customSongProfile?state.customSongProfile.name:'Mein Klangprofil')+'" data-song-profile-name></label></div><div class="hdms-actions"><button class="hdms-btn" type="button" id="hdms-song-profile-apply">Profil anwenden</button><button class="hdms-btn" type="button" id="hdms-song-profile-save">Aktuelle Auswahl als eigenes Profil speichern</button></div><div class="hdms-muted" aria-live="polite">Eigene Profile werden im Projekt gespeichert und beim Projekttransfer mitgenommen.</div></div>';
          out+='<div class="hdms-card"><b>1 · Songidee und Liedtext</b><label class="hdms-label" for="'+esc(songPromptId)+'" style="margin-top:8px">Beschreibe deinen Song</label><textarea id="'+esc(songPromptId)+'" class="hdms-song-text" data-song-field="prompt" rows="3" maxlength="4000" placeholder="z. B. Ein emotionaler Êzîdî-Song über Liebe, Heimat, Tawûsî Melek, Hoffnung und Zusammenhalt.">'+esc(draft.prompt)+'</textarea><div class="hdms-row" style="margin-top:8px;justify-content:space-between"><label class="hdms-label" for="'+esc(songLyricsId)+'">Liedtext / Lyrics</label><button class="hdms-btn" id="hdms-song-lyrics-generate" '+(lyricsReady?'':'disabled')+'>✨ Liedtext mit KI schreiben</button></div><textarea id="'+esc(songLyricsId)+'" class="hdms-song-text" data-song-field="lyrics" rows="12" maxlength="30000" placeholder="[Strophe 1]&#10;Schreibe oder füge hier deinen eigenen Liedtext ein …">'+esc(draft.lyrics)+'</textarea><div class="hdms-muted">Der Text bleibt als bearbeitbarer Projektentwurf gespeichert. Ohne angeschlossenen Lyrics-Dienst wird kein zufälliger Beispieltext als KI-Ergebnis ausgegeben.</div></div>';
          out+='<div class="hdms-card"><b>2 · Musikalische Gestaltung</b><div class="hdms-song-grid"><label for="'+esc(songFieldId('language'))+'">Sprache<select id="'+esc(songFieldId('language'))+'" class="hdms-number" style="width:100%" data-song-field="language"><option value="de" '+(draft.language==='de'?'selected':'')+'>Deutsch</option><option value="en" '+(draft.language==='en'?'selected':'')+'>English</option><option value="ku-kmr" '+(draft.language==='ku-kmr'?'selected':'')+'>Kurmancî</option><option value="ku-sor" '+(draft.language==='ku-sor'?'selected':'')+'>Soranî</option><option value="bad" '+(draft.language==='bad'?'selected':'')+'>Badînî</option><option value="gor" '+(draft.language==='gor'?'selected':'')+'>Goranî / Hawramî</option><option value="he" '+(draft.language==='he'?'selected':'')+'>עברית / Hebräisch</option><option value="ar" '+(draft.language==='ar'?'selected':'')+'>العربية / Arabisch</option><option value="fr" '+(draft.language==='fr'?'selected':'')+'>Français</option><option value="tr" '+(draft.language==='tr'?'selected':'')+'>Türkçe</option><option value="es" '+(draft.language==='es'?'selected':'')+'>Español</option><option value="it" '+(draft.language==='it'?'selected':'')+'>Italiano</option><option value="la" '+(draft.language==='la'?'selected':'')+'>Latina / Latein</option><option value="ru" '+(draft.language==='ru'?'selected':'')+'>Русский / Russisch</option></select></label>';
          if(['ku-kmr','ku-sor','bad','gor'].indexOf(draft.language)>=0){
            out+='<p class="hdms-muted" data-kurdish-language-notice>Hinweis zur kurdischen Gesangssprache: ACE-Step führt Kurdisch derzeit nicht in seiner offiziellen Liste unterstützter Gesangssprachen. Für Kurmanji, Sorani, Badini oder Gorani bitte eigenen Liedtext eingeben. HalDo übermittelt deinen Text unverändert mit ACE-Steps Fallback-Spracheinstellung „unknown“. Automatische kurdische Sample-Lyrics sind gesperrt; Aussprache und Gesangsqualität sind noch nicht offiziell bestätigt.</p>';
          }
          out+='<label for="'+esc(songFieldId('genre'))+'">Genre<select id="'+esc(songFieldId('genre'))+'" class="hdms-number" style="width:100%" data-song-field="genre">'+musicCatalogOptions(MUSIC_CATALOG.genres,draft.genre,false,true)+'</select></label>';
          out+='<label for="'+esc(songFieldId('mood'))+'">Stimmung<select id="'+esc(songFieldId('mood'))+'" class="hdms-number" style="width:100%" data-song-field="mood"><option value="emotional" '+(draft.mood==='emotional'?'selected':'')+'>Emotional</option><option value="hopeful" '+(draft.mood==='hopeful'?'selected':'')+'>Hoffnungsvoll</option><option value="joyful" '+(draft.mood==='joyful'?'selected':'')+'>Fröhlich</option><option value="romantic" '+(draft.mood==='romantic'?'selected':'')+'>Romantisch</option><option value="melancholic" '+(draft.mood==='melancholic'?'selected':'')+'>Melancholisch</option><option value="epic" '+(draft.mood==='epic'?'selected':'')+'>Episch</option><option value="calm" '+(draft.mood==='calm'?'selected':'')+'>Ruhig</option><option value="dark" '+(draft.mood==='dark'?'selected':'')+'>Düster</option><option value="energetic" '+(draft.mood==='energetic'?'selected':'')+'>Energetisch</option><option value="spiritual" '+(draft.mood==='spiritual'?'selected':'')+'>Spirituell</option></select></label>';
          out+='<label for="'+esc(songFieldId('voice'))+'">Gesangsbesetzung<select id="'+esc(songFieldId('voice'))+'" class="hdms-number" style="width:100%" data-song-field="voice"><option value="female" '+(draft.voice==='female'?'selected':'')+'>Weibliche Lead-Stimme</option><option value="male" '+(draft.voice==='male'?'selected':'')+'>Männliche Lead-Stimme</option><option value="duet" '+(draft.voice==='duet'?'selected':'')+'>Duett · gemischt</option><option value="duet-female-female" '+(draft.voice==='duet-female-female'?'selected':'')+'>Duett · zwei Frauen</option><option value="duet-male-male" '+(draft.voice==='duet-male-male'?'selected':'')+'>Duett · zwei Männer</option><option value="group-female" '+(draft.voice==='group-female'?'selected':'')+'>Frauengruppe</option><option value="group-male" '+(draft.voice==='group-male'?'selected':'')+'>Männergruppe</option><option value="group-mixed" '+(draft.voice==='group-mixed'?'selected':'')+'>Gemischte Gruppe</option><option value="choir" '+(draft.voice==='choir'?'selected':'')+'>Chor / mehrstimmig</option><option value="call-response" '+(draft.voice==='call-response'?'selected':'')+'>Call-and-response</option><option value="lead-backing" '+(draft.voice==='lead-backing'?'selected':'')+'>Lead + Background-Gesang</option><option value="instrumental" '+(draft.voice==='instrumental'?'selected':'')+'>Instrumental ohne Gesang</option></select></label>';
          var creationModeOptions=[
             ['auto','Automatisch aus Idee'],['description-to-song','Beschreibung zu Song'],
             ['lyrics-to-song','Eigener Text zu Song'],['instrumental-first','Zuerst Instrumental'],
             ['with-vocals','Gesangsversion aus Songidee / Liedtext'],
             ['voice-first','Zuerst Gesang / Stimme'],['hummed-melody','Gesummte Melodie als Vorlage'],
             ['single-track','Einzelne Instrumentenspur als Vorlage'],['midi-notes','MIDI / Noten als Vorlage'],
             ['develop-existing','Eigenen Song weiterentwickeln'],['section-replace','Einzelnen Abschnitt neu erzeugen'],
             ['style-variants','Mehrere Stilvarianten'],['karaoke','Karaoke / Begleitversion'],
             ['extend-song','Song verlängern / kürzen']
           ];
           out+='<label>Erstellungsweg<select class="hdms-number" data-song-field="creationMode">'+creationModeOptions.map(function(option){
             var supported=SUPPORTED_PROVIDER_CREATION_MODES.indexOf(option[0])>=0;
             return '<option value="'+option[0]+'" '+(draft.creationMode===option[0]?'selected':'')+(supported?'':' disabled')+'>'+option[1]+(supported?'':' · noch nicht verfügbar')+'</option>';
           }).join('')+'</select></label>';
          out+='<label>Stilrichtung<select class="hdms-number" data-song-field="style">'+[['auto','Automatisch passend'],['traditional','Traditionell'],['modern','Modern'],['world-fusion','World Fusion'],['acoustic','Akustisch'],['orchestral','Orchestral'],['cinematic','Filmisch'],['electronic','Elektronisch'],['live-band','Live-Band'],['lofi','Lo-Fi'],['minimal','Minimalistisch'],['dance','Tanz / Club'],['arabesk','Arabesk'],['turku','Türküler'],['halay','Halay'],['zeybek','Zeybek'],['horon','Horon'],['makam','Makam'],['fasıl','Fasıl'],['dengbej','Dengbêj'],['kilam','Kilam'],['govend','Govend'],['dabke','Dabke'],['maqam','Arabische Maqam-Tradition'],['tarab','Tarab'],['flamenco','Flamenco'],['fado','Fado'],['sevdalinka','Sevdalinka'],['salsa','Salsa'],['cumbia','Cumbia'],['samba','Samba'],['tango','Tango'],['highlife','Highlife'],['amapiano','Amapiano'],['gamelan','Gamelan'],['qawwali','Qawwali'],['bhajan','Bhajan'],['k-pop','K-Pop']].map(function(option){return '<option value="'+option[0]+'" '+(draft.style===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          out+='<label>Regionale Musikform / Tradition / Tonsystem<select class="hdms-number" data-song-field="regionalForm">'+musicCatalogOptions(allMusicForms(),draft.regionalForm,true,true)+'</select></label>';
          var selectedMusicForm=allMusicForms().find(function(item){return item.id===draft.regionalForm;});
          if(selectedMusicForm&&selectedMusicForm.description)out+='<p class="hdms-muted" data-music-form-description>'+esc(selectedMusicForm.description)+'</p>';
          if(selectedMusicForm&&selectedMusicForm.providerPolicy==='protected-cultural-review')out+='<div class="hdms-status" data-music-form-protection><b>Geschützte sakrale / gemeinschaftliche Überlieferung</b><p class="hdms-muted">Diese Form wird nicht automatisch als gewöhnliches Pop-Genre behandelt. Lokaler Skizzenbau und eine Übermittlung an einen KI-Dienst bleiben gesperrt, bis du die bewusste Nutzung für genau diese Form bestätigst.</p><label style="display:flex;align-items:flex-start;gap:8px"><input type="checkbox" data-song-cultural-approval data-form-id="'+esc(selectedMusicForm.id)+'" '+(draft.culturalApprovalForm===selectedMusicForm.id?'checked':'')+'><span>Ich habe den kulturellen Kontext geprüft und möchte diese Form ausdrücklich als kreative Referenz für diesen Song verwenden.</span></label></div>';
          out+='<label>Stimmlage<select class="hdms-number" data-song-field="voiceRange"><option value="low" '+(draft.voiceRange==='low'?'selected':'')+'>Tief</option><option value="medium" '+(draft.voiceRange==='medium'?'selected':'')+'>Mittel</option><option value="high" '+(draft.voiceRange==='high'?'selected':'')+'>Hoch</option><option value="custom" '+(draft.voiceRange==='custom'?'selected':'')+'>Eigener Umfang / offen</option></select></label>';
          out+='<label>Stimmklang<select class="hdms-number" data-song-field="voiceTone">'+['natural','soft','powerful','raspy','clear','airy','warm','bright','dark','emotional','restrained'].map(function(value){return '<option value="'+value+'" '+(draft.voiceTone===value?'selected':'')+'>'+({'natural':'Natürlich','soft':'Sanft','powerful':'Kräftig','raspy':'Rau','clear':'Klar','airy':'Hauchig','warm':'Warm','bright':'Hell','dark':'Dunkel','emotional':'Emotional','restrained':'Zurückhaltend'}[value])+'</option>';}).join('')+'</select></label>';
          out+='<label>Gesangstechnik<select class="hdms-number" data-song-field="voiceDelivery">'+[['singing','Gesang'],['rap','Rap'],['spoken','Rezitation / Sprechgesang'],['humming','Summen'],['yodel','Jodeln'],['call-response','Rufgesang / Wechselgesang'],['traditional-ornamentation','Traditionelle Verzierungen']].map(function(option){return '<option value="'+option[0]+'" '+(draft.voiceDelivery===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          out+='<label>Anzahl der Stimmen<input class="hdms-number" type="number" min="1" max="16" data-song-field="voiceCount" value="'+draft.voiceCount+'"></label>';
          out+='<label>Songabschnitt für gezielte Bearbeitung<select class="hdms-number" data-song-field="editSection">'+[['full-song','Gesamter Song'],['intro','Intro'],['verse','Strophe'],['pre-chorus','Pre-Chorus'],['chorus','Refrain'],['bridge','Bridge'],['solo','Solo'],['break','Break'],['outro','Outro']].map(function(option){return '<option value="'+option[0]+'" '+(draft.editSection===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          out+='<label>Eigene Stilbeschreibung<input class="hdms-number" maxlength="500" data-song-field="customStyle" value="'+esc(draft.customStyle)+'" placeholder="Region, Epoche, Rhythmus, Klangfarbe …"></label>';
          out+='<label>Songaufbau<select class="hdms-number" data-song-field="structure">'+[['auto','Automatisch aufbauen'],['verse-chorus','Strophen + Refrain'],['verse-chorus-bridge','Intro · Strophe · Refrain · Bridge · Outro'],['instrumental-build','Instrumentaler Spannungsbogen'],['cinematic-journey','Filmischer Aufbau'],['ambient-evolving','Atmosphärisch / frei']].map(function(option){return '<option value="'+option[0]+'" '+(draft.structure===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          out+='<label>Tonart<select class="hdms-number" data-song-field="keyScale">'+['auto','C major','G major','D major','A major','E major','F major','Bb major','A minor','E minor','D minor','G minor','C minor'].map(function(key){return '<option value="'+esc(key)+'" '+(draft.keyScale===key?'selected':'')+'>'+(key==='auto'?'Automatisch erkennen':esc(key))+'</option>';}).join('')+'</select></label>';
          out+='<label>Taktart<select class="hdms-number" data-song-field="timeSignature"><option value="auto" '+(draft.timeSignature==='auto'?'selected':'')+'>Automatisch</option><option value="4/4" '+(draft.timeSignature==='4/4'?'selected':'')+'>4/4</option><option value="3/4" '+(draft.timeSignature==='3/4'?'selected':'')+'>3/4</option><option value="6/8" '+(draft.timeSignature==='6/8'?'selected':'')+'>6/8</option><option value="2/4" '+(draft.timeSignature==='2/4'?'selected':'')+'>2/4</option></select></label>';
out+='<label>Songdauer (Min:Sek)<select class="hdms-number" data-song-field="duration">'+[[30,'0:30'],[60,'1:00'],[90,'1:30'],[120,'2:00'],[150,'2:30'],[180,'3:00'],[210,'3:30'],[240,'4:00'],[300,'5:00'],[360,'6:00'],[420,'7:00'],[480,'8:00'],[540,'9:00'],[600,'10:00']].map(function(option){return '<option value="'+option[0]+'" '+(draft.duration===option[0]?'selected':'')+'>'+option[1]+'</option>';}).join('')+'</select></label>';
          out+='<label for="'+esc(songFieldId('bpm'))+'">Tempo (BPM)<input id="'+esc(songFieldId('bpm'))+'" class="hdms-number" style="width:100%" type="number" min="40" max="240" step="1" data-song-field="bpm" value="'+draft.bpm+'"></label></div><label class="hdms-muted" style="display:flex;align-items:center;gap:8px;margin-top:8px"><input type="checkbox" data-song-field="autoArrange" '+(draft.autoArrange?'checked':'')+'> Automatische Songstruktur / Arrangement verwenden</label><p class="hdms-muted">KI-Zieldauer: 0:30 bis 10:00 Minuten. Der lokale Instrumental-Entwurf bleibt ein eigener 8-Takt-DAW-Sketch. Der Audio-Import erlaubt bis zu 10 Minuten pro Datei; das 20-MiB-Dateilimit bleibt als Browserschutz bestehen. Gesangsbesetzung, Stimmlage und Stimmklang sind getrennte Wünsche und werden erst nach Provider-Hörtests als unterstützte Ausgabe bestätigt. Sakrale Formen wie Qewl und Beyt sind gesondert gekennzeichnet und benötigen kulturelle Prüfung und geeignete Erlaubnis.</p><div class="hdms-label" style="margin:12px 0 7px">Instrumente A–Z · nach Kultur und Region auswählen</div>'; var localTonePlan=buildLocalTonePlan(draft);
          out+='<div class="hdms-status" data-local-synth-plan data-local-lead-family="'+esc(localTonePlan.lead.family)+'" data-local-lead-instrument="'+esc(localTonePlan.lead.instrumentId)+'" data-local-chords-family="'+esc(localTonePlan.chords.family)+'" data-local-chords-instrument="'+esc(localTonePlan.chords.instrumentId)+'" data-local-bass-family="'+esc(localTonePlan.bass.family)+'" data-local-percussion-kind="'+esc(localTonePlan.percussion.kind)+'" data-local-percussion-instrument="'+esc(localTonePlan.percussion.instrumentId)+'">Lokale HalDo-Synthese-Näherung · '+esc(localTonePlanText(localTonePlan))+'. Die Instrumentauswahl verändert hier Filter, Hüllkurve und Klangwellenform; authentische Originalsamples sind nicht enthalten.</div><div class="hdms-song-grid"><label>Region / Kultur filtern<select class="hdms-number" data-song-instrument-region><option value="">Alle Kulturen und Regionen</option>'+sortedMusicItems(MUSIC_CATALOG.regions||[]).map(function(region){return '<option value="'+esc(region.id)+'">'+esc(region.name)+'</option>';}).join('')+'</select></label><label>Instrument suchen<input class="hdms-number" type="search" data-song-instrument-search placeholder="Name, Kultur oder Instrumentenfamilie …"></label></div><div class="hdms-song-instruments" data-song-instrument-list">'+sortedMusicItems(MUSIC_CATALOG.instruments).map(function(item){var fieldId=songFieldId('instrument-'+item.id),regionInfo=(MUSIC_CATALOG.regions||[]).find(function(region){return region.id===item.region;}),searchText=[item.name,item.culture,item.family,regionInfo&&regionInfo.name,item.description,item.review||''].join(' ').toLocaleLowerCase();return '<label for="'+esc(fieldId)+'" data-instrument-option data-instrument-region="'+esc(item.region||'global')+'" data-instrument-search-text="'+esc(searchText)+'"><input id="'+esc(fieldId)+'" type="checkbox" data-song-instrument="'+esc(item.id)+'" '+(draft.instruments.indexOf(item.id)>=0?'checked':'')+'><span><b>'+esc(item.name)+'</b><small style="display:block;color:#9eb8ca;font-size:9px">'+esc(item.family||'Instrument')+' · '+esc(item.culture||'Weltweit')+'</small>'+(item.protectedContext?'<small style="display:block;color:#f0c978;font-size:9px">Sakraler Kontext · kulturell sorgfältig behandeln</small>':'')+(item.review?'<small style="display:block;color:#f0c978;font-size:9px">Prüfung: '+esc(item.review)+'</small>':'')+'</span></label>';}).join('')+'</div><p class="hdms-muted">Die Auswahl wird im Songentwurf gespeichert und als Instrumentwunsch an einen später verbundenen Provider übergeben. Die vorhandene lokale DAW spielt weiterhin ihre geprüften Synth-/Drum-Spuren; Originalsamples aller hier aufgeführten Instrumente sind noch nicht installiert. Ein Katalogeintrag ist keine Behauptung, dass ein authentischer Klang bereits verfügbar ist.</p></div>';
          out+='<div class="hdms-card"><b>3 · Song erstellen und in der DAW bearbeiten</b><p class="hdms-muted">Der lokale Weg erzeugt echte, editierbare Synth-/Drum-Patterns und Piano-Roll-Noten – keine KI-Singstimme. KI-Lyrics und KI-Audio verwenden nur einen verbundenen Backend-Adapter. API-Schlüssel gehören niemals in dieses öffentliche Browser-JavaScript.</p><div class="hdms-row"><button class="hdms-btn active" id="hdms-song-local" type="button">🎹 Instrumental-Entwurf lokal bauen</button><button class="hdms-btn" id="hdms-song-generate" '+(songCanGenerate?'':'disabled')+' title="'+esc(songReadinessNote)+'">🎤 KI-Song-Audio generieren</button><button class="hdms-btn" id="hdms-song-clear">Entwurf leeren</button></div><div class="hdms-status" id="hdms-song-status" aria-live="polite">'+(songReadinessNote|| (songCanGenerate?'KI-Audio-Generator bereit.':'Kein KI-Audio-Backend verbunden. Die KI-Taste bleibt gesperrt; den lokalen Instrumental-Entwurf kannst du trotzdem bauen.'))+'</div></div>';
        }else if(tab==='sequencer'){

          out+='<div class="hdms-card"><b>Pattern-Verwaltung</b><div class="hdms-row" style="margin-top:8px"><select class="hdms-number" id="hdms-pattern-select" style="min-width:145px;flex:1">';
          state.patterns.forEach(function(p){out+='<option value="'+esc(p.id)+'" '+(p.id===state.activePatternId?'selected':'')+'>'+esc(p.name)+'</option>';});
          out+='</select><input class="hdms-number" id="hdms-pattern-name" maxlength="48" value="'+esc((state.patterns.find(function(p){return p.id===state.activePatternId;})||{}).name||'Pattern')+'" aria-label="Pattern-Name" style="width:145px"><button class="hdms-btn" id="hdms-pattern-rename">Umbenennen</button></div><div class="hdms-actions" style="margin-top:8px"><button class="hdms-btn" id="hdms-pattern-new">＋ Neu</button><button class="hdms-btn" id="hdms-pattern-duplicate">⧉ Duplizieren</button><button class="hdms-btn" id="hdms-pattern-delete">✕ Löschen</button><span class="hdms-muted">'+state.patterns.length+'/32 Patterns</span></div></div>';
          out+='<div class="hdms-card"><div class="hdms-muted" style="margin-bottom:8px">16 Schritte · Jedes Pattern besitzt eigene Spuren und Piano-Noten</div><div style="overflow-x:auto"><div class="hdms-grid" data-hde-menu-ignore>';
          out+='<div class="hdms-label">SPUR</div>';for(var i=0;i<16;i++)out+='<div class="hdms-label" style="justify-content:center">'+(i+1)+'</div>';
          TRACKS.forEach(function(t){out+='<div class="hdms-label" style="color:'+t.color+'">'+t.name+'</div>';for(var j=0;j<16;j++){var on=state.tracks[t.id].steps[j];out+='<button class="hdms-step '+(on?'on':'')+'" style="--step:'+t.color+'" data-track="'+t.id+'" data-step="'+j+'" aria-label="'+esc(t.name)+' Schritt '+(j+1)+'" aria-pressed="'+on+'"></button>'; }});
          out+='</div></div></div>';
        }else if(tab==='arrangement'){
          var pageCount=Math.max(1,Math.ceil(state.arrangement.length/ARRANGEMENT_PAGE_BARS));
          arrangementPage=Math.max(0,Math.min(arrangementPage,pageCount-1));
          var pageStart=arrangementPage*ARRANGEMENT_PAGE_BARS,pageEnd=Math.min(state.arrangement.length,pageStart+ARRANGEMENT_PAGE_BARS);
          var tempoBarLimit=maxArrangementBarsForTempo(state.bpm),addCount=Math.max(0,Math.min(ARRANGEMENT_BAR_STEP,tempoBarLimit-state.arrangement.length));
          var durationOverLimit=getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05;
          out+='<div class="hdms-card"><b>Arrangement-Timeline · '+state.arrangement.length+' Takte</b><div class="hdms-muted">Bis zu 600 Takte – abhängig vom Tempo maximal 10 Minuten. Die Takte werden in Seiten zu 32 Takten angezeigt; Wiedergabe und MIDI/WAV-Export nutzen weiterhin die vollständige Reihenfolge. WAV rendert in speicherschonenden 12-Sekunden-Segmenten.</div>';
          if(durationOverLimit)out+='<div class="hdms-status" role="status">Die aktuelle Anordnung überschreitet bei '+state.bpm+' BPM die 10-Minuten-Grenze. Kürze die Timeline oder verschiebe/kürze Audio-Clips, bevor du WAV exportierst.</div>';
          out+='<div class="hdms-row" style="margin-top:10px"><span class="hdms-muted" id="hdms-arrangement-length">'+state.arrangement.length+' / '+tempoBarLimit+' Takte bei '+state.bpm+' BPM</span><button class="hdms-btn" id="hdms-arrangement-add-bars" '+(addCount<=0||durationOverLimit?'disabled':'')+'>＋ '+addCount+' Takte hinzufügen</button><button class="hdms-btn" id="hdms-arrangement-remove-bars" '+(!arrangementTailIsEmpty()?'disabled':'')+'>− 8 leere Takte entfernen</button></div>';
          out+='<div class="hdms-row" style="align-items:center;justify-content:space-between;margin:10px 0"><button type="button" class="hdms-btn" id="hdms-arrangement-page-prev" '+(arrangementPage<=0?'disabled':'')+' aria-label="Vorherige Arrangement-Seite">← Vorherige</button><span class="hdms-muted" id="hdms-arrangement-page-label" aria-live="polite">Takte '+(pageStart+1)+'–'+pageEnd+' · Seite '+(arrangementPage+1)+'/'+pageCount+'</span><button type="button" class="hdms-btn" id="hdms-arrangement-page-next" '+(arrangementPage>=pageCount-1?'disabled':'')+' aria-label="Nächste Arrangement-Seite">Nächste →</button></div>';
          out+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:12px">';
          for(var bar=pageStart;bar<pageEnd;bar++){var selectedId=state.arrangement[bar]||'';out+='<label class="hdms-card" style="margin:0;padding:9px"><b>Takt '+(bar+1)+'</b><select class="hdms-number" data-arrangement-bar="'+bar+'" style="width:100%;margin-top:7px"><option value="">— Stille —</option>';state.patterns.forEach(function(p){out+='<option value="'+esc(p.id)+'" '+(p.id===selectedId?'selected':'')+'>'+esc(p.name)+'</option>';});out+='</select></label>';}
          out+='</div><div class="hdms-card"><b>Audio-Clips · '+state.audioClips.length+'</b><div class="hdms-muted">Importierte Audiodateien werden an der gewählten Taktposition in Echtzeit und im WAV-Export verwendet.</div>';
          if(!state.audioClips.length)out+='<div class="hdms-muted">Noch keine Audio-Clips. Importiere eine Datei im Tab „Audio-Dateien“ und füge sie dort zum Arrangement hinzu.</div>';
          state.audioClips.forEach(function(c){var asset=state.audioAssets.find(function(a){return a.id===c.assetId;});out+='<div class="hdms-card" style="margin:8px 0;padding:9px"><div class="hdms-row" style="justify-content:space-between"><span style="min-width:0;flex:1"><b>'+esc(asset?asset.name:'Fehlende Audiodatei')+'</b><span class="hdms-muted"> · Takt '+(c.bar+1)+'</span></span><input class="hdms-number" type="number" min="1" max="'+Math.max(1,state.arrangement.length)+'" value="'+(c.bar+1)+'" data-clip-bar="'+esc(c.id)+'" aria-label="Audio-Clip Taktposition" style="width:92px"><button class="hdms-btn" data-clip-remove="'+esc(c.id)+'">Entfernen</button></div><div class="hdms-row" style="margin-top:8px"><label class="hdms-muted" style="flex:1">Lautstärke <input class="hdms-input" type="range" min="0" max="100" value="'+Math.round(c.gain*100)+'" data-clip-gain="'+esc(c.id)+'"></label><label class="hdms-muted" style="flex:1">Panorama <input class="hdms-input" type="range" min="-100" max="100" value="'+Math.round(c.pan*100)+'" data-clip-pan="'+esc(c.id)+'"></label></div><div class="hdms-row" style="margin-top:8px"><label class="hdms-muted" style="flex:1">Start (s) <input class="hdms-number" type="number" min="0" max="'+(asset?Number(asset.duration).toFixed(3):'0')+'" step="0.01" value="'+Number(c.trimStart||0).toFixed(2)+'" data-clip-trim-start="'+esc(c.id)+'" aria-label="Audio-Clip Startzeit"></label><label class="hdms-muted" style="flex:1">Ende (s) <input class="hdms-number" type="number" min="0.01" max="'+(asset?Number(asset.duration).toFixed(3):'0.01')+'" step="0.01" value="'+Number(c.trimEnd||(asset&&asset.duration)||0.01).toFixed(2)+'" data-clip-trim-end="'+esc(c.id)+'" aria-label="Audio-Clip Endzeit"></label></div></div>';});
          out+='</div><div class="hdms-actions" style="margin-top:10px"><button class="hdms-btn" id="hdms-arrangement-fill">Aktives Pattern auf alle Takte</button><button class="hdms-btn" id="hdms-arrangement-clear">Timeline leeren</button></div></div>';
        }else if(tab==='piano'){
          out+='<div class="hdms-card"><b>Piano Roll · C3–B5</b><div class="hdms-muted">Klicke ein Feld, um eine MIDI-Note zu setzen oder zu entfernen. Piano-Noten werden beim Abspielen und Export entsprechend der Arrangement-Reihenfolge verwendet.</div><div style="overflow-x:auto;margin-top:10px"><div data-hde-menu-ignore style="display:grid;grid-template-columns:52px repeat(16,minmax(18px,1fr));gap:3px;min-width:420px">';
          for(var pitch=83;pitch>=48;pitch--){var names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];out+='<div class="hdms-label">'+names[pitch%12]+(Math.floor(pitch/12)-1)+'</div>';for(var col=0;col<16;col++){var found=state.pianoNotes.some(function(n){return n.step===col&&n.note===pitch;});out+='<button class="hdms-step '+(found?'on':'')+'" style="--step:#60a5fa;height:19px" data-piano-step="'+col+'" data-piano-note="'+pitch+'" aria-label="'+names[pitch%12]+' Schritt '+(col+1)+'" aria-pressed="'+found+'"></button>';}}
          out+='</div></div><button class="hdms-btn active" id="hdms-midi-export" style="margin-top:10px;width:100%">⬇ MIDI-Datei exportieren</button></div>';
        }else if(tab==='audio'){
          out+='<div class="hdms-card"><b>Mikrofonaufnahme</b><div class="hdms-muted">Nimm Gesang, Sprache oder ein Instrument über das Mikrofon auf. Nach dem Stoppen wird die Aufnahme lokal in deiner Audio-Bibliothek (IndexedDB) gespeichert. Es wird nichts hochgeladen. Beim Wechsel aus diesem Tab wird eine laufende Aufnahme beendet.</div><div class="hdms-actions" style="margin-top:10px"><button class="hdms-btn active" id="hdms-mic-record" type="button">● Mikrofonaufnahme starten</button><button class="hdms-btn" id="hdms-mic-stop" type="button" disabled>■ Aufnahme beenden</button><button class="hdms-btn" id="hdms-mic-cancel" type="button" disabled>✕ Verwerfen</button></div><div id="hdms-mic-status" class="hdms-status" aria-live="polite">Mikrofon ist aus. Du startest jede Aufnahme selbst.</div></div>';
          out+='<div class="hdms-card"><b>Audio-Dateien importieren</b><div class="hdms-muted">Audiodateien werden decodiert und lokal in IndexedDB gespeichert (max. 20 MiB und 10 Minuten pro Datei). Projekt-JSON enthält keine Audiodatei.</div><div class="hdms-actions" style="margin-top:10px"><button class="hdms-btn active" id="hdms-audio-import-trigger">＋ Audiodatei importieren</button><input id="hdms-audio-file" type="file" accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.oga,.opus,.flac" style="display:none"></div></div>';
          out+='<div class="hdms-card"><b>Lokale Audio-Bibliothek · '+state.audioAssets.length+'</b>';
          if(!state.audioAssets.length)out+='<div class="hdms-muted">Noch keine Audiodateien importiert.</div>';
          state.audioAssets.forEach(function(a){out+='<div class="hdms-row" style="justify-content:space-between;border-top:1px solid rgba(120,180,220,.16);padding:9px 0"><div style="min-width:0;flex:1"><b>'+esc(a.name)+'</b><div class="hdms-muted">'+(a.duration||0).toFixed(1)+' s · '+Math.round((a.size||0)/1024)+' KB · '+esc(a.type)+'</div></div><button class="hdms-btn" data-audio-play="'+esc(a.id)+'">▶ Anhören</button><button class="hdms-btn" data-audio-download="'+esc(a.id)+'">⬇ Originaldatei</button><button class="hdms-btn" data-audio-add="'+esc(a.id)+'">＋ Zum Arrangement</button></div>';});
          out+='<div class="hdms-muted">Die Audiodateien bleiben lokal in IndexedDB. Mit „Projekt + Audio (ZIP)“ kannst du das vollständige Projekt einschließlich dieser Medien exportieren und auf einem anderen Browser wiederherstellen.</div></div>';
        }else if(tab==='mixer'){
          out+='<div class="hdms-card"><b>Spur-Mixer</b><div class="hdms-muted">Lautstärke, Panorama, Stummschaltung und Solo pro Spur</div>';
          TRACKS.forEach(function(t){var x=state.tracks[t.id];out+='<div class="hdms-mixrow"><b style="color:'+t.color+'">'+t.name+'</b><label class="hdms-muted">VOL<input class="hdms-input" type="range" min="0" max="100" value="'+Math.round(x.vol*100)+'" data-vol="'+t.id+'"></label><label class="hdms-muted">PAN<input class="hdms-input" type="range" min="-100" max="100" value="'+Math.round(x.pan*100)+'" data-pan="'+t.id+'"></label><div><button class="hdms-btn '+(x.mute?'active':'')+'" data-mute="'+t.id+'">M</button><button class="hdms-btn '+(x.solo?'active':'')+'" data-solo="'+t.id+'">S</button></div></div>';});
          out+='</div>';
        }else{
          out+='<div class="hdms-card"><b>Master-Kanal</b><div class="hdms-mixrow"><b>Master</b><label class="hdms-muted">LEVEL<input class="hdms-input" type="range" min="0" max="100" value="'+Math.round(state.master*100)+'" data-master></label><span></span><span></span></div><div class="hdms-mixrow"><b>Reverb</b><label class="hdms-muted">SEND<input class="hdms-input" type="range" min="0" max="100" value="'+Math.round(state.reverb*100)+'" data-reverb></label><span></span><span></span></div><div class="hdms-mixrow"><b>Delay</b><label class="hdms-muted">SEND<input class="hdms-input" type="range" min="0" max="100" value="'+Math.round(state.delay*100)+'" data-delay></label><span></span><span></span></div><div class="hdms-muted">WAV-Export rendert alle angezeigten Arrangement-Takte einschließlich der gewählten Patterns und Piano-Noten bis zu 10 Minuten in speicherschonenden 12-Sekunden-Segmenten. MIDI exportiert die Noten des vollständigen Arrangements als Standard-MIDI-Datei.</div><button class="hdms-btn active" id="hdms-export" style="margin-top:12px;width:100%">⬇ WAV exportieren</button><button class="hdms-btn" id="hdms-midi-export" style="margin-top:8px;width:100%">⬇ MIDI-Datei exportieren</button></div>';
        }
        panel.innerHTML=out;
        if(tab==='song')panel.querySelectorAll('[data-song-field]').forEach(function(el){
          if(!el.id)el.id=root.id+'-song-'+el.getAttribute('data-song-field');
        });
      }
      function makeGraph(ctx,reverbTemplate){
        var master=ctx.createGain(),analyser=ctx.createAnalyser(),reverb=ctx.createConvolver(),delay=ctx.createDelay(1),delayFb=ctx.createGain(),delayWet=ctx.createGain(),revWet=ctx.createGain(),tracks={};
        master.gain.value=state.master;analyser.fftSize=128;
        var ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.35),ctx.sampleRate);
        for(var c=0;c<2;c++){var data=ir.getChannelData(c);if(reverbTemplate&&reverbTemplate.numberOfChannels>=2&&reverbTemplate.length===ir.length)data.set(reverbTemplate.getChannelData(c));else for(var n=0;n<data.length;n++)data[n]=(Math.random()*2-1)*Math.pow(1-n/data.length,2.4);}
        reverb.buffer=ir;delay.delayTime.value=.27;delayFb.gain.value=.24;delayWet.gain.value=state.delay;revWet.gain.value=state.reverb;
        delay.connect(delayFb);delayFb.connect(delay);delay.connect(delayWet);delayWet.connect(master);reverb.connect(revWet);revWet.connect(master);
        master.connect(analyser);analyser.connect(ctx.destination);
        TRACKS.forEach(function(t){var input=ctx.createGain(),pan=ctx.createStereoPanner(),gain=ctx.createGain(),sendR=ctx.createGain(),sendD=ctx.createGain();input.connect(pan);pan.connect(gain);gain.connect(master);pan.connect(sendR);sendR.connect(reverb);pan.connect(sendD);sendD.connect(delay);tracks[t.id]={input:input,pan:pan,gain:gain,sendR:sendR,sendD:sendD};});
        return {master:master,analyser:analyser,tracks:tracks,ctx:ctx,revWet:revWet,delayWet:delayWet,reverbImpulse:ir};
      }
      function syncGraph(g,source,at){var tracks=(source&&source.tracks)||state.tracks,when=at==null?g.ctx.currentTime:at;g.master.gain.setTargetAtTime(state.master,when,.015);g.revWet.gain.setTargetAtTime(state.reverb,when,.015);g.delayWet.gain.setTargetAtTime(state.delay,when,.015);var live=activeTracks(tracks);TRACKS.forEach(function(t){var x=tracks[t.id],n=g.tracks[t.id];n.gain.gain.setTargetAtTime(live.indexOf(t)>=0?1:0,when,.005);n.pan.pan.setTargetAtTime(x.pan,when,.005);n.sendR.gain.setTargetAtTime(x.sendR == null ? 0.35 : x.sendR,when,.005);n.sendD.gain.setTargetAtTime(x.sendD == null ? 0.35 : x.sendD,when,.005);});}
      function midi(n){return 440*Math.pow(2,(n-69)/12);}
      function note(ctx,g,id,freq,dur,vol,type,when,tone){
        var t=when==null?ctx.currentTime:when;if(vol<=.0001)return;
        tone=tone||{};var o=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
        o.type=tone.waveform||type||'triangle';o.frequency.setValueAtTime(freq,t);
        filter.type='lowpass';filter.frequency.value=Math.min(ctx.sampleRate*.45,Number(tone.cutoff)||(id==='bass'?950:3400));
        var attack=Math.max(.001,Math.min(Number(tone.attack)||.012,dur*.35));
        var decayPoint=Math.max(attack+.001,Math.min(Number(tone.decayPoint)||.55,dur*.94));
        var sustain=Math.max(.05,Math.min(1,Number(tone.sustain)||.36));
        gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(vol,t+attack);
        gain.gain.exponentialRampToValueAtTime(Math.max(.0001,vol*sustain),t+decayPoint);
        gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
        o.connect(filter);filter.connect(gain);gain.connect(g.tracks[id].input);
        if(Number(tone.vibratoHz)>0&&Number(tone.vibratoDepth)>0){
          var vibrato=ctx.createOscillator(),depth=ctx.createGain();
          vibrato.frequency.setValueAtTime(tone.vibratoHz,t);depth.gain.setValueAtTime(tone.vibratoDepth,t);
          vibrato.connect(depth);depth.connect(o.frequency);vibrato.start(t);vibrato.stop(t+dur+.025);
        }
        o.start(t);o.stop(t+dur+.025);
      }
      function drum(ctx,g,id,vol,when,profile){
        var t=when==null?ctx.currentTime:when,o,amp,src,filter;
        profile=profile||{};
        if(vol<=.0001)return;
        if(id==='kick'){
          o=ctx.createOscillator();amp=ctx.createGain();o.type='sine';
          o.frequency.setValueAtTime(Number(profile.kickStart)||145,t);
          o.frequency.exponentialRampToValueAtTime(Number(profile.kickEnd)||42,t+Math.max(.06,Number(profile.kickDuration)||.24));
          amp.gain.setValueAtTime(vol,t);amp.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.06,Number(profile.kickDuration)||.24));
          o.connect(amp);amp.connect(g.tracks[id].input);o.start(t);o.stop(t+Math.max(.06,Number(profile.kickDuration)||.24)+.01);
        }else{
          var seconds=id==='hat'?(Number(profile.hatNoise)||.045):(Number(profile.snareNoise)||.19);
          var len=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
          for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,id==='hat'?3:2.6);
          src=ctx.createBufferSource();src.buffer=buf;filter=ctx.createBiquadFilter();filter.type='highpass';
          filter.frequency.value=id==='hat'?(Number(profile.hatCutoff)||6500):(Number(profile.snareCutoff)||1200);
          amp=ctx.createGain();amp.gain.setValueAtTime(vol*(id==='hat'?.42:1),t);amp.gain.exponentialRampToValueAtTime(.0001,t+seconds);
          src.connect(filter);filter.connect(amp);amp.connect(g.tracks[id].input);src.start(t);src.stop(t+seconds);
        }
      }
      function schedule(ctx,g,index,when,patternData){
        var source=patternData||state,tracks=source.tracks||state.tracks,notes=source.pianoNotes||[],live=activeTracks(tracks),x,vol;
        var tones=buildLocalTonePlan(state.songDraft||DEFAULT.songDraft);
        syncGraph(g,source,when);
        TRACKS.forEach(function(t){if(live.indexOf(t)<0)return;x=tracks[t.id];if(!x.steps[index])return;vol=x.vol;
          if(t.kind==='drum')drum(ctx,g,t.id,vol,when,tones.percussion);
          else if(t.id==='piano')notes.filter(function(n){return n.step===index;}).forEach(function(n){note(ctx,g,'piano',midi(n.note),n.duration,vol*n.velocity,'triangle',when,tones.piano);});
          else if(t.id==='bass')note(ctx,g,t.id,midi(45),.23,vol,'sawtooth',when,tones.bass);
          else if(t.id==='chords')[57,60,64].forEach(function(n){note(ctx,g,t.id,midi(n),.42,vol*.31,'triangle',when,tones.chords);});
          else if(t.id==='lead')note(ctx,g,t.id,midi([69,72,74,76,79,81,84,86][index%8]),.22,vol,'triangle',when,tones.lead);
          else note(ctx,g,t.id,midi([57,60,62,64,67,69,72,74][(index+2)%8]),.28,vol,'sine',when,tones.vocal);
        });
      }
      function patternById(id){return state.patterns.find(function(p){return p.id===id;})||null;}
      async function loadAudioClipBuffers(ctx){
        var next={};
        for(var i=0;i<state.audioClips.length;i++){
          var clip=state.audioClips[i];if(next[clip.assetId])continue;
          var record=await mediaRequest('readonly',function(store){return store.get(clip.assetId);});
          if(!record||!record.data)throw new Error('Audio-Asset fehlt: '+clip.assetId+'. Bitte Datei erneut importieren.');
          next[clip.assetId]=await ctx.decodeAudioData(await mediaToArrayBuffer(record.data));
        }
        audioClipBuffers=next;return next;
      }
      // Every arrangement clip gets its own gain/pan chain so overlapping clips cannot alter each other's stereo image.
      function scheduleAudioClips(ctx,g,barIndex,when){
        state.audioClips.filter(function(c){return c.bar===barIndex;}).forEach(function(clip){
          var buffer=audioClipBuffers[clip.assetId];if(!buffer)throw new Error('Audio-Clip konnte nicht geladen werden: '+clip.assetId);
          var source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();source.buffer=buffer;gain.gain.value=clip.gain;pan.pan.value=clip.pan;source.connect(gain);gain.connect(pan);pan.connect(g.master);var start=Math.max(0,Math.min(buffer.duration-0.01,Number(clip.trimStart)||0)),end=Math.max(start+0.01,Math.min(buffer.duration,Number(clip.trimEnd)||buffer.duration));source.start(when,start,end-start);
        });
      }
      function scheduleAudioClipsInRange(ctx,g,rangeStart,rangeEnd,barSeconds){
        state.audioClips.forEach(function(clip){
          var buffer=audioClipBuffers[clip.assetId];if(!buffer)throw new Error('Audio-Clip konnte nicht geladen werden: '+clip.assetId);
          var clipStart=Math.max(0,Number(clip.bar)||0)*barSeconds;
          var trimStart=Math.max(0,Math.min(buffer.duration-0.01,Number(clip.trimStart)||0));
          var trimEnd=Math.max(trimStart+0.01,Math.min(buffer.duration,Number(clip.trimEnd)||buffer.duration));
          var clipEnd=clipStart+(trimEnd-trimStart),activeStart=Math.max(rangeStart,clipStart),activeEnd=Math.min(rangeEnd,clipEnd);
          if(activeEnd<=activeStart)return;
          var source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
          source.buffer=buffer;gain.gain.value=clip.gain;pan.pan.value=clip.pan;source.connect(gain);gain.connect(pan);pan.connect(g.master);
          source.start(Math.max(0,activeStart-rangeStart),trimStart+(activeStart-clipStart),activeEnd-activeStart);
        });
      }
      function getArrangementDurationSeconds(){
        var barSeconds=60/state.bpm*4,duration=barSeconds*state.arrangement.length;
        state.audioClips.forEach(function(clip){
          var asset=state.audioAssets.find(function(item){return item.id===clip.assetId;});
          if(!asset)return;
          var assetDuration=Math.max(.01,Number(asset.duration)||.01);
          var trimStart=Math.max(0,Math.min(assetDuration-.01,Number(clip.trimStart)||0));
          var trimEnd=Math.max(trimStart+.01,Math.min(assetDuration,Number(clip.trimEnd)||assetDuration));
          duration=Math.max(duration,Math.max(0,Number(clip.bar)||0)*barSeconds+(trimEnd-trimStart));
        });
        return duration;
      }
      function generatedSongClipIsInArrangement(){
        var song=state.songDraft||{},assetId=String(song.lastGeneratedAudioAssetId||'');
        return song.lastMode==='ai-audio'&&!!assetId&&Array.isArray(state.audioClips)&&state.audioClips.some(function(clip){return clip.assetId===assetId;});
      }
      function stop(){
        playing=false;if(timer){clearInterval(timer);timer=null;}if(raf){cancelAnimationFrame(raf);raf=0;}if(playBtn)playBtn.textContent='▶ Wiedergabe';
        if(audio){var old=audio;audio=null;graph=null;try{old.close();}catch(e){}}
        if(generatedSongPerforming&&H.LivingAvatar&&typeof H.LivingAvatar.setState==='function')H.LivingAvatar.setState('idle');
        generatedSongPerforming=false;
        say('Wiedergabe gestoppt.');
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','stopped',{detail:'Die Musikwiedergabe wurde gestoppt; der persönliche Foto-Performer ist wieder bereit.'});
      }
      async function start(){
        if(playing)return;
        var AC=window.AudioContext||window.webkitAudioContext;if(!AC){say('Dieser Browser unterstützt Web Audio nicht.');return;}
        try{audio=new AC();graph=makeGraph(audio);syncGraph(graph);await loadAudioClipBuffers(audio);if(audio.state==='suspended')await audio.resume();}catch(e){if(audio){try{audio.close();}catch(ignore){}audio=null;graph=null;}say('Audio konnte nicht gestartet werden: '+e.message);if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:e.message});return;}
        playing=true;step=0;var interval=(60/state.bpm)/4,started=audio.currentTime+.04;
        generatedSongPerforming=generatedSongClipIsInArrangement();
        if(generatedSongPerforming&&H.LivingAvatar&&typeof H.LivingAvatar.setState==='function')H.LivingAvatar.setState('performing');
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music',generatedSongPerforming?'performing':'playing',{detail:generatedSongPerforming?'Dein gespeicherter generierter Song wird jetzt über das Arrangement abgespielt. Der persönliche Foto-Performer begleitet die echte Audiospur.':state.projectName+' · '+state.bpm+' BPM · lokaler Sequencer'});
        if(playBtn)playBtn.textContent='⏸ Pause';
        var arrangementBars=state.arrangement.length;
        var arrangementDuration=getArrangementDurationSeconds(),patternLoopDuration=interval*16*arrangementBars,longForm=arrangementDuration>patternLoopDuration+.05;
        var totalSteps=Math.max(arrangementBars*16,Math.ceil(arrangementDuration/interval));
        timer=setInterval(function(){
          if(!playing||!audio||!graph)return;
          var at=started+step*interval,barIndex=Math.floor(step/16);
          if(barIndex<arrangementBars){var pattern=patternById(state.arrangement[barIndex]);if(pattern)schedule(audio,graph,step%16,Math.max(audio.currentTime+.008,at),pattern);}
          if(step%16===0&&barIndex<arrangementBars)scheduleAudioClips(audio,graph,barIndex,Math.max(audio.currentTime+.008,at));
          step++;
          if(longForm&&step>=totalSteps){stop();say('Langform-Wiedergabe vollständig beendet · '+(arrangementDuration/60).toFixed(1)+' Minuten.');}
          else if(!longForm&&step>=arrangementBars*16){step=0;started=audio.currentTime+.04;}
        },Math.max(20,interval*1000));
        function draw(){if(!playing||!graph)return;raf=requestAnimationFrame(draw);var canvas=root.querySelector('#hdms-viz');if(!canvas)return;var c=canvas.getContext('2d'),arr=new Uint8Array(graph.analyser.frequencyBinCount);graph.analyser.getByteFrequencyData(arr);c.clearRect(0,0,canvas.width,canvas.height);var w=canvas.width/arr.length;for(var i=0;i<arr.length;i++){var h=arr[i]/255*canvas.height;c.fillStyle='#22d3ee';c.fillRect(i*w,canvas.height-h,Math.max(1,w-2),h);}}
        draw();say('Arrangement läuft · '+state.bpm+' BPM · '+(longForm?(arrangementDuration/60).toFixed(1)+' Minuten Langform':arrangementBars+' Takte'));
      }
      function renderExportGraph(ctx,reverbTemplate){
        var g=makeGraph(ctx,reverbTemplate);syncGraph(g);return g;
      }
      async function exportWav(){
        var btn=root.querySelector('#hdms-export');if(!btn)return;btn.disabled=true;btn.textContent='Rendere WAV…';
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','rendering',{detail:'Der Arrangement-Mix wird in speicherschonenden Segmenten gerendert.'});
        try{
          var Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)throw new Error('OfflineAudioContext wird nicht unterstützt.');
          var renderDuration=getArrangementDurationSeconds();
          if(renderDuration>MAX_SONG_DURATION_SECONDS+0.05)throw new Error('Der Arrangement-Mixdown ist länger als 10 Minuten. Bitte kürze die Timeline oder die Audio-Clips.');
          var arrangementBars=state.arrangement.length,stepDur=60/state.bpm/4,barSeconds=stepDur*16;
          var total=Math.max(barSeconds*arrangementBars,renderDuration)+.8,rate=44100,totalFrames=Math.ceil(total*rate),channels=2,dataSize=totalFrames*channels*2;
          if(dataSize>0xFFFFFFFF-36)throw new Error('Der WAV-Export überschreitet die Dateigröße des PCM-WAV-Formats.');
          var header=new ArrayBuffer(44),v=new DataView(header);
          function str(o,value){for(var i=0;i<value.length;i++)v.setUint8(o+i,value.charCodeAt(i));}
          str(0,'RIFF');v.setUint32(4,36+dataSize,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,dataSize,true);
          var fileParts=[header],chunkFrames=Math.floor(WAV_EXPORT_CHUNK_SECONDS*rate),chunkCount=Math.ceil(totalFrames/chunkFrames),reverbTemplate=null,buffersLoaded=false;
          for(var chunkIndex=0,chunkStartFrame=0;chunkStartFrame<totalFrames;chunkIndex++,chunkStartFrame+=chunkFrames){
            var frames=Math.min(chunkFrames,totalFrames-chunkStartFrame),renderStartFrame=Math.max(0,chunkStartFrame-Math.ceil(WAV_EXPORT_PRE_ROLL_SECONDS*rate));
            var renderFrameCount=chunkStartFrame+frames-renderStartFrame,renderStartSeconds=renderStartFrame/rate,renderEndSeconds=(chunkStartFrame+frames)/rate;
            var ctx=new Offline(channels,renderFrameCount,rate),g=renderExportGraph(ctx,reverbTemplate);
            if(!reverbTemplate)reverbTemplate=g.reverbImpulse;
            if(!buffersLoaded){await loadAudioClipBuffers(ctx);buffersLoaded=true;}
            for(var bar=0;bar<arrangementBars;bar++){
              var pattern=patternById(state.arrangement[bar]);if(!pattern)continue;
              var barStart=bar*barSeconds;if(barStart>=renderEndSeconds)break;
              for(var i=0;i<16;i++){
                var eventSeconds=barStart+i*stepDur;
                if(eventSeconds<renderStartSeconds||eventSeconds>=renderEndSeconds)continue;
                schedule(ctx,g,i,eventSeconds-renderStartSeconds,pattern);
              }
            }
            scheduleAudioClipsInRange(ctx,g,renderStartSeconds,renderEndSeconds,barSeconds);
            var buffer=await ctx.startRendering(),sourceOffsetFrames=chunkStartFrame-renderStartFrame,pcm=new ArrayBuffer(frames*channels*2),pcmView=new DataView(pcm),channelData=[];
            for(var c=0;c<channels;c++)channelData.push(buffer.getChannelData(c));
            for(var sampleIndex=0;sampleIndex<frames;sampleIndex++){
              var sourceIndex=sourceOffsetFrames+sampleIndex,writeOffset=sampleIndex*channels*2;
              for(var channelIndex=0;channelIndex<channels;channelIndex++){
                var sample=Math.max(-1,Math.min(1,channelData[channelIndex][sourceIndex]));
                pcmView.setInt16(writeOffset+channelIndex*2,sample<0?sample*32768:sample*32767,true);
              }
            }
            fileParts.push(pcm);
            btn.textContent='WAV '+Math.round((chunkIndex+1)/chunkCount*100)+' %';
            if(chunkIndex+1<chunkCount){say('WAV-Export: Abschnitt '+(chunkIndex+1)+'/'+chunkCount+' gerendert …');await new Promise(function(resolve){setTimeout(resolve,0);});}
          }
          download('HalDo-Music-Studio-'+state.bpm+'BPM.wav',new Blob(fileParts,{type:'audio/wav'}));say('WAV erfolgreich gerendert und exportiert ('+(total/60).toFixed(1)+' Minuten).');
          if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','exported',{detail:'Der WAV-Mixdown wurde vollständig in Segmenten gerendert und exportiert.'});
        }catch(e){say('Exportfehler: '+e.message);if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','error',{detail:'WAV-Export fehlgeschlagen: '+String(e&&e.message||e)});}finally{btn.disabled=false;btn.textContent='⬇ WAV exportieren';}
      }
      function exportMidi(){
        try{
          var ppq=480,stepTicks=ppq/4,stepSeconds=60/state.bpm/4;
          function gmPatchForTone(tone,fallback){
            var id=String(tone&&tone.instrumentId||'').toLowerCase();
            var map={
              piano:[0,'Acoustic Grand Piano'],santur:[15,'Dulcimer'],marimba:[12,'Marimba'],
              kalimba:[108,'Kalimba'],mbira:[108,'Kalimba'],sitar:[104,'Sitar'],
              tembur:[24,'Nylon Guitar'],tanbur:[24,'Nylon Guitar'],dutar:[24,'Nylon Guitar'],
              saz:[24,'Nylon Guitar'],oud:[24,'Nylon Guitar'],guitar:[24,'Nylon Guitar'],
              harp:[46,'Orchestral Harp'],koto:[107,'Koto'],shamisen:[106,'Shamisen'],pipa:[105,'Banjo'],
              violin:[40,'Violin'],erhu:[40,'Violin'],gadulka:[40,'Violin'],rabab:[40,'Violin'],
              crwth:[110,'Fiddle'],viol:[41,'Viola'],cello:[42,'Cello'],strings:[48,'String Ensemble'],
              accordion:[21,'Accordion'],melodeon:[21,'Accordion'],
              duduk:[68,'Oboe'],qernete:[68,'Oboe'],'duduk-balkan':[74,'Recorder'],
              flute:[73,'Flute'],hulusi:[73,'Flute'],ney:[75,'Pan Flute'],nay:[75,'Pan Flute'],shabbaba:[73,'Flute'],
              hichiriki:[68,'Oboe'],miṭbadj:[71,'Clarinet'],sipsi:[68,'Oboe'],
              zurna:[68,'Oboe'],trutruca:[57,'Trombone'],synth:[81,'Saw Lead'],bass:[32,'Acoustic Bass']
            };
            var selected=map[id];
            if(selected)return {program:selected[0],name:selected[1],instrumentId:id,approximation:true};
            return {program:fallback.program,name:fallback.name,instrumentId:id||'haldo-generic',approximation:true};
          }
          function percussionMidiNotes(profile){
            if(profile&&profile.kind==='talking-drum')return {kick:60,snare:61,hat:42};
            if(profile&&profile.kind==='tabla')return {kick:60,snare:61,hat:42};
            if(profile&&profile.kind==='goblet-drum')return {kick:64,snare:62,hat:42};
            if(profile&&profile.kind==='frame-drum')return {kick:36,snare:54,hat:42};
            if(profile&&profile.kind==='large-drum')return {kick:36,snare:43,hat:42};
            return {kick:36,snare:38,hat:42};
          }
          var tonePlan=buildLocalTonePlan(state.songDraft||DEFAULT.songDraft);
          var midiPatches={
            bass:gmPatchForTone(tonePlan.bass,{program:32,name:'Acoustic Bass'}),
            chords:gmPatchForTone(tonePlan.chords,{program:48,name:'String Ensemble'}),
            lead:gmPatchForTone(tonePlan.lead,{program:80,name:'Lead 1 (Square)'}),
            vocal:gmPatchForTone(tonePlan.vocal,{program:52,name:'Choir Aahs'}),
            piano:gmPatchForTone(tonePlan.piano,{program:0,name:'Acoustic Grand Piano'})
          };
          var percussionNotes=percussionMidiNotes(tonePlan.percussion);
          function vlq(value){
            var buffer=value&0x7F,out=[];
            while((value>>=7)){buffer<<=8;buffer|=((value&0x7F)|0x80);}
            while(true){out.push(buffer&255);if(buffer&0x80)buffer>>=8;else break;}
            return out;
          }
          function u32(n){return [(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];}
          function ascii(value){return String(value).split('').map(function(ch){return ch.charCodeAt(0)&255;});}
          function utf8(value){
            var encoded=unescape(encodeURIComponent(String(value)));
            return Array.prototype.map.call(encoded,function(ch){return ch.charCodeAt(0);});
          }
          function makeTrackChunk(name,events,description){
            var nameBytes=utf8(name);
            events.push({tick:0,order:-2,bytes:[0xFF,0x03].concat(vlq(nameBytes.length),nameBytes)});
            if(description){
              var descriptionBytes=utf8(description);
              events.push({tick:0,order:-1.5,bytes:[0xFF,0x01].concat(vlq(descriptionBytes.length),descriptionBytes)});
            }
            events.sort(function(a,b){return a.tick-b.tick||a.order-b.order;});
            var data=[],lastTick=0;
            events.forEach(function(event){
              var tick=Math.max(lastTick,Math.round(event.tick));
              data=data.concat(vlq(tick-lastTick),event.bytes);
              lastTick=tick;
            });
            data=data.concat([0x00,0xFF,0x2F,0x00]);
            return ascii('MTrk').concat(u32(data.length),data);
          }
          var microseconds=Math.round(60000000/state.bpm);
          var chunks=[makeTrackChunk('Tempo',[{
            tick:0,order:0,bytes:[0xFF,0x51,0x03,(microseconds>>16)&255,(microseconds>>8)&255,microseconds&255]
          }])];
          var config={
            kick:{channel:9,program:null,note:percussionNotes.kick,duration:.12},
            snare:{channel:9,program:null,note:percussionNotes.snare,duration:.12},
            hat:{channel:9,program:null,note:percussionNotes.hat,duration:.08},
            bass:{channel:0,program:midiPatches.bass.program,patch:midiPatches.bass,duration:.23},
            chords:{channel:1,program:midiPatches.chords.program,patch:midiPatches.chords,duration:.42,notes:[57,60,64],velocityScale:.31},
            lead:{channel:2,program:midiPatches.lead.program,patch:midiPatches.lead,duration:.22,sequence:[69,72,74,76,79,81,84,86]},
            vocal:{channel:3,program:midiPatches.vocal.program,patch:midiPatches.vocal,duration:.28,sequence:[57,60,62,64,67,69,72,74]},
            piano:{channel:4,program:midiPatches.piano.program,patch:midiPatches.piano,duration:.22}
          };
          TRACKS.forEach(function(track){
            var setup=config[track.id],events=[];
            if(!setup)return;
            var percussionTrack=setup.channel===9;
            var selectedPatch=setup.patch||null;
            var sourceTone=track.id==='lead'?tonePlan.lead:track.id==='chords'?tonePlan.chords:track.id==='bass'?tonePlan.bass:track.id==='vocal'?tonePlan.vocal:track.id==='piano'?tonePlan.piano:null;
            var chosenName=sourceTone&&sourceTone.instrumentName||tonePlan.percussion.instrumentName;
            var patchName=selectedPatch&&selectedPatch.name||'GM Drum Map';
            var trackLabel=track.name+' · '+chosenName+' · '+patchName+(percussionTrack?'':' (Näherung)');
            var description=percussionTrack
              ? 'HalDo percussion request: '+chosenName+'; GM percussion note '+setup.note+'; synthetic/GM approximation, not an original sample.'
              : 'HalDo instrument request: '+chosenName+'; General MIDI patch '+setup.program+' '+patchName+'; approximation only, not an authentic sample.';
            if(setup.program!==null){
              events.push({tick:0,order:-1,bytes:[0xC0+setup.channel,setup.program]});
            }
            for(var bar=0;bar<state.arrangement.length;bar++){
              var pattern=patternById(state.arrangement[bar]);
              if(!pattern)continue;
              var lanes=pattern.tracks||state.tracks;
              var lane=lanes&&lanes[track.id];
              if(!lane||!Array.isArray(lane.steps))continue;
              var anySolo=TRACKS.some(function(candidate){
                return !!(lanes[candidate.id]&&lanes[candidate.id].solo);
              });
              if(lane.mute||(anySolo&&!lane.solo))continue;
              var volume=Number(lane.vol);
              if(!Number.isFinite(volume))volume=track.vol;
              volume=Math.max(0,Math.min(1,volume));
              function addNote(step,noteNumber,durationSeconds,velocityScale){
                var pitch=Math.max(0,Math.min(127,Math.round(Number(noteNumber))));
                var factor=Number.isFinite(Number(velocityScale))?Number(velocityScale):1;
                var velocity=Math.max(1,Math.min(127,Math.round(volume*factor*127)));
                var startTick=(bar*16+step)*stepTicks;
                var durationTicks=Math.max(24,Math.round(Math.max(.02,Math.min(8,Number(durationSeconds)||setup.duration))/stepSeconds*stepTicks));
                events.push({tick:startTick,order:1,bytes:[0x90+setup.channel,pitch,velocity]});
                events.push({tick:startTick+durationTicks,order:0,bytes:[0x80+setup.channel,pitch,0]});
              }
              if(track.id==='piano'){
                (Array.isArray(pattern.pianoNotes)?pattern.pianoNotes:[]).forEach(function(note){
                  if(!note||!Number.isInteger(note.step)||note.step<0||note.step>=16||!lane.steps[note.step])return;
                  var noteVelocity=Math.max(.05,Math.min(1,Number(note.velocity)||.75));
                  addNote(note.step,note.note,note.duration, noteVelocity);
                });
                continue;
              }
              for(var step=0;step<16;step++){
                if(!lane.steps[step])continue;
                if(track.id==='chords'){
                  setup.notes.forEach(function(pitch){addNote(step,pitch,setup.duration,setup.velocityScale);});
                }else if(setup.sequence){
                  addNote(step,setup.sequence[step%setup.sequence.length],setup.duration,1);
                }else{
                  addNote(step,setup.note,setup.duration,1);
                }
              }
            }
            chunks.push(makeTrackChunk(trackLabel,events,description));
          });
          var bytes=ascii('MThd').concat(u32(6),[0x00,0x01,0x00,chunks.length,(ppq>>8)&255,ppq&255]);
          chunks.forEach(function(chunk){bytes=bytes.concat(chunk);});
          download('HalDo-Music-Studio-'+state.bpm+'BPM.mid',new Blob([new Uint8Array(bytes)],{type:'audio/midi'}));
          say('MIDI-Datei exportiert · '+state.arrangement.length+' Takte · Instrument-Patches und Percussion-Wünsche aus der Songauswahl enthalten (GM-Näherungen).');
        }catch(e){say('MIDI-Exportfehler: '+e.message);}
      }
      function isSongCreationModeSupported(mode){
        return SUPPORTED_PROVIDER_CREATION_MODES.indexOf(String(mode||'auto'))>=0;
      }
      function unsupportedSongCreationModeMessage(draft){
        var mode=String(draft&&draft.creationMode||'auto');
        if(isSongCreationModeSupported(mode))return '';
        return 'Der Erstellungsweg „'+mode+'“ ist noch nicht verfügbar. Unterstützt sind derzeit Songidee, eigener Liedtext, Gesangsversion und Instrumentalproduktion. MIDI-, Summen-, Einzelspur- und Abschnitts-Bearbeitung werden erst nach eigener Integration freigeschaltet.';
      }
      function buildLocalInstrumental(){
        var draft=songPayload();
        var unsupportedModeMessage=unsupportedSongCreationModeMessage(draft);
        if(unsupportedModeMessage){say(unsupportedModeMessage);return;}
        if(musicFormApprovalMissing(draft)){say('Diese geschützte Form benötigt eine ausdrückliche kulturelle Bestätigung, bevor eine lokale Skizze erstellt wird.');return;}
        if(!draft.prompt.trim()&&!draft.lyrics.trim()){
          say('Bitte zuerst eine Songidee oder einen Liedtext eingeben.');
          root.querySelector('[data-song-field="prompt"]')?.focus();return;
        }
        var hasExisting=state.audioClips.length>0||state.patterns.some(function(pattern){
          return (pattern.pianoNotes||[]).length>0||TRACKS.some(function(track){
            return pattern.tracks&&pattern.tracks[track.id]&&pattern.tracks[track.id].steps&&pattern.tracks[track.id].steps.some(Boolean);
          });
        });
        if(hasExisting&&typeof window.confirm==='function'&&!window.confirm('Eine neue Songskizze ersetzt die aktuelle '+state.arrangement.length+'-Takt-Anordnung. Vorhandene Patterns und importierte Audiodateien bleiben im Projekt erhalten. Fortfahren?'))return;
        if(state.patterns.length>28){
          say('Es sind höchstens 32 Patterns pro Projekt erlaubt. Bitte lösche zuerst alte Patterns oder exportiere ein neues Projekt.');
          return;
        }
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','composing',{detail:'Die lokale, deterministische Songskizze wird aufgebaut; sie ist keine KI-Singstimme.'});
        var draftText=[draft.prompt,draft.lyrics,draft.genre,draft.regionalForm,draft.mood].join('|');
        var words=(draft.lyrics.match(/[\p{L}\p{N}']+/gu)||draft.prompt.match(/[\p{L}\p{N}']+/gu)||['HalDo','Song']);
        var seed=0;
        for(var si=0;si<draftText.length;si++)seed=(seed*31+draftText.charCodeAt(si))>>>0;
        var minor=['emotional','romantic','melancholic','dark'].indexOf(draft.mood)>=0;
        var scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
        var folkGenres=['world','ezidi','kurdish','folk','turkish-folk','balkan-folk','english-folk','sevdalinka','indian-classical','persian','arabic'];
        var danceForms=['halay','govend','horon','zeybek','dabke','kolo','cocek','semah'];
        var syncopatedGenres=['afrobeat','highlife','amapiano','salsa','samba','cumbia','reggaeton','bossa-nova','soca','kompa','calypso','funk','choro','balkan-brass'];
        var clubGenres=['pop','electronic','hiphop','k-pop','j-pop','house','techno','trance','drum-and-bass','dubstep','uk-garage','disco'];
        var folk=folkGenres.indexOf(draft.genre)>=0;
        var folkDance=danceForms.indexOf(draft.regionalForm)>=0;
        var syncopated=syncopatedGenres.indexOf(draft.genre)>=0;
        var dance=clubGenres.indexOf(draft.genre)>=0||folkDance||syncopated;
        var rap=draft.genre==='rap';
        var kickSteps=folkDance?[0,6,10,14]:syncopated?[0,3,8,10,14]:folk?[0,6,10,14]:dance?[0,4,8,12]:rap?[0,6,10]:[0,8];
        var snareSteps=folkDance?[3,9,15]:syncopated?[4,11]:folk?[3,9,15]:[4,12];
        var hatSteps=syncopated?[0,3,4,7,8,11,12,15]:folk?[0,2,3,5,6,8,9,11,12,14,15]:[0,2,4,6,8,10,12,14];
        var bassSteps=folkDance||folk?[0,6,10,14]:syncopated?[0,3,6,10,14]:dance?[0,4,8,12]:rap?[0,6,10]:[0,8];
        var sections=[
          {name:'Song · Intro'},
          {name:'Song · Strophe'},
          {name:'Song · Refrain'},
          {name:'Song · Bridge'}
        ];
        var created=[];
        sections.forEach(function(section,sectionIndex){
          var tracks=clone(DEFAULT.tracks),notes=[];
          TRACKS.forEach(function(track){tracks[track.id].steps.fill(false);});
          var kick=sectionIndex===0?[0,8]:kickSteps;
          var snare=sectionIndex===0?[12]:snareSteps;
          var hats=hatSteps;
          kick.forEach(function(step){tracks.kick.steps[step]=true;});
          snare.forEach(function(step){tracks.snare.steps[step]=true;});
          hats.forEach(function(step){if(sectionIndex!==0||step%4===0)tracks.hat.steps[step]=true;});
          bassSteps.forEach(function(step){tracks.bass.steps[step]=true;});
          [0,4,8,12].forEach(function(step){if(sectionIndex!==0||step===0||step===8)tracks.chords.steps[step]=true;});
          for(var step=0;step<16;step+=2){
            var word=String(words[(sectionIndex*5+step/2+seed)%words.length]||'Song');
            var charCode=0;for(var ci=0;ci<word.length;ci++)charCode=(charCode+word.charCodeAt(ci)*(ci+1))>>>0;
            var degree=(charCode+seed+sectionIndex*3+step)%scale.length;
            var octave=(step===0||step===8||sectionIndex===2&&step%4===0)?12:0;
            var note=60+scale[degree]+octave;
            if(note>83)note-=12;
            notes.push({step:step,note:note,velocity:step%4===0?.78:.58,duration:sectionIndex===2?.32:.22});
            tracks.piano.steps[step]=true;
            if(step%4===0||sectionIndex===2)tracks.lead.steps[step]=true;
            if(step===2||step===6||step===10||step===14)tracks.vocal.steps[step]=true;
          }
          var pattern={id:makePatternId(),name:section.name,tracks:tracks,pianoNotes:notes};
          state.patterns.push(pattern);created.push(pattern);
        });
        state.bpm=draft.bpm;state.bars=8;state.activePatternId=created[2].id;
        state.tracks=clone(created[2].tracks);state.pianoNotes=clone(created[2].pianoNotes);
        state.arrangement=[created[0].id,created[1].id,created[2].id,created[1].id,created[2].id,created[3].id,created[2].id,created[2].id];
        state.songDraft=cleanSongDraft(Object.assign({},draft,{lastMode:'local-instrumental',lastGeneratedAt:new Date().toISOString()}));
        var projectSaved=save();
        tab='sequencer';state.selected='sequencer';render();bind();
        say(projectSaved
          ? 'Lokaler Instrumental-Entwurf erstellt und gespeichert: vier bearbeitbare Patterns, 8 Takte und Piano-Noten. Keine KI-Singstimme wurde erzeugt. Wechsle zu Wiedergabe oder exportiere WAV/MIDI.'
          : 'Lokaler Instrumental-Entwurf ist im offenen Fenster erstellt, aber NICHT dauerhaft gespeichert. Bitte exportiere das Projekt, bevor du das Fenster schließt. Es wurde keine KI-Singstimme erzeugt.');
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','drafted',{detail:'Vier bearbeitbare Patterns · 8 Takte · Piano-Roll-Noten · kein KI-Gesang'});
      }
      function collectArtistProfile(){
        var profile=Object.assign({},state.artistProfile||DEFAULT.artistProfile||{});
        panel.querySelectorAll('[data-artist-profile-field]').forEach(function(el){
          profile[el.getAttribute('data-artist-profile-field')]=el.value;
        });
        state.artistProfile=cleanArtistProfile(profile);
        return state.artistProfile;
      }
      function collectSongDraft(){
        var draft=state.songDraft||cleanSongDraft(null);
        panel.querySelectorAll('[data-song-field]').forEach(function(el){
          var key=el.getAttribute('data-song-field');
          draft[key]=key==='duration'||key==='voiceCount'?Number(el.value):key==='autoArrange'?!!el.checked:String(el.value||'');
        });
        draft.instruments=Array.from(panel.querySelectorAll('[data-song-instrument]:checked')).map(function(el){return el.getAttribute('data-song-instrument');});
        var culturalApproval=panel.querySelector('[data-song-cultural-approval]');
        draft.culturalApprovalForm=culturalApproval&&culturalApproval.checked&&culturalApproval.getAttribute('data-form-id')===draft.regionalForm?draft.regionalForm:'';
        state.songDraft=cleanSongDraft(draft);
        return state.songDraft;
      }
      function songPayload(){
        var draft=collectSongDraft();
        return {
          prompt:draft.prompt,lyrics:draft.lyrics,language:draft.language,genre:draft.genre,
          instrumentNames:draft.instruments.map(function(id){var item=MUSIC_CATALOG.instruments.find(function(candidate){return candidate.id===id;});return item?item.name:id;}),
          regionalFormName:(function(){var item=allMusicForms().find(function(candidate){return candidate.id===draft.regionalForm;});return item?item.name:draft.regionalForm;})(),
          mood:draft.mood,voice:draft.voice,profile:draft.profile,creationMode:draft.creationMode,
          style:draft.style,regionalForm:draft.regionalForm,customStyle:draft.customStyle,
          structure:draft.structure,editSection:draft.editSection,voiceRange:draft.voiceRange,
          voiceTone:draft.voiceTone,voiceDelivery:draft.voiceDelivery,voiceCount:draft.voiceCount,
          keyScale:draft.keyScale==='auto'?'':draft.keyScale,timeSignature:draft.timeSignature==='auto'?'':draft.timeSignature,
          autoArrange:draft.autoArrange,duration:draft.duration,bpm:draft.bpm,durationSeconds:draft.duration,
          instrumental:draft.creationMode==='instrumental-first'||draft.voice==='instrumental',
          instruments:draft.instruments.slice(),
          musicCatalogVersion:MUSIC_CATALOG.version,
          instrumentProfiles:MUSIC_CATALOG.instruments.filter(function(item){return draft.instruments.indexOf(item.id)>=0;}).map(function(item){return {id:item.id,name:item.name,region:item.region,culture:item.culture,family:item.family,availability:item.availability||'provider-request-only',protectedContext:!!item.protectedContext,review:item.review||'',source:item.source||''};}),
          musicGenreProfile:(MUSIC_CATALOG.genres||[]).find(function(item){return item.id===draft.genre;})||null,
          regionalFormProfile:allMusicForms().find(function(item){return item.id===draft.regionalForm;})||null,
          culturalApprovalForm:draft.culturalApprovalForm,
          culturalReviewRequired:musicFormNeedsApproval(draft.regionalForm),
          audioFormat:'mp3',projectName:state.projectName,format:'audio'
        };
      }
      function songNeedsSampleLanguageModel(draft){
        var lyrics=String(draft&&draft.lyrics||'').trim();
        var instrumental=!!(draft&&(draft.instrumental===true||draft.creationMode==='instrumental-first'||draft.voice==='instrumental'));
        return !lyrics&&!instrumental;
      }
      function canGenerateSongAudio(api,draft,status){
        if(!isSongCreationModeSupported(draft&&draft.creationMode))return false;
        if(typeof api?.generateSong!=='function')return false;
        var current=status||(typeof api.getStatus==='function'?api.getStatus():null);
        if(current&&current.audioReady===false)return false;
        if(api.kind==='local-acestep-bridge'&&songNeedsSampleLanguageModel(draft)&&current&&current.llmReady===false)return false;
        return true;
      }
      function songAudioReadinessMessage(api,draft,status){
        var unsupportedModeMessage=unsupportedSongCreationModeMessage(draft);
        if(unsupportedModeMessage)return unsupportedModeMessage;
        if(!api||typeof api.generateSong!=='function'){
          return 'Kein KI-Audio-Backend verbunden. Verbinde einen echten Musik-Provider; der lokale Instrumental-Entwurf bleibt unabhängig davon verfügbar.';
        }
        var current=status||(typeof api.getStatus==='function'?api.getStatus():null);
        if(api.kind==='local-acestep-bridge'){
          if(!current||current.checked!==true){
            return 'Die lokale KI-Verbindung wurde noch nicht geprüft. Starte ACE-Step 1.5 und die HalDo Music AI Bridge und klicke anschließend auf „Verbindung prüfen“.';
          }
          if(current.audioReady===false){
            return String(current.message||'Das ACE-Step-DiT-Audiomodell ist noch nicht bereit. Prüfe die lokale Systemdiagnose.');
          }
          if(current.audioReady===true&&current.llmReady===false&&songNeedsSampleLanguageModel(draft)){
            return 'Für eine Gesangsversion nur aus der Songidee muss das optionale ACE-Step-5Hz-Language-Model geladen sein. Gib eigene Lyrics ein oder wähle „Zuerst Instrumental“ bzw. „Instrumental ohne Gesang“.';
          }
        }else if(current&&current.audioReady===false){
          return String(current.message||'Der verbundene KI-Audio-Dienst ist noch nicht bereit.');
        }
        return '';
      }
      function createProductionTask(studio,type,api){return H.LiveProductionWorld&&typeof H.LiveProductionWorld.createTask==='function'?H.LiveProductionWorld.createTask(studio,type,api):{taskId:studio+'-'+Date.now().toString(36),providerId:String(api&&(api.providerId||api.id||api.kind)||'connected-'+studio+'-provider'),taskType:type,progress:null};}
      function waitForMusicProvider(operationFactory,signal){
        return new Promise(function(resolve,reject){
          var settled=false;
          function cleanup(){if(signal)signal.removeEventListener('abort',onAbort);}
          function finish(error,value){if(settled)return;settled=true;cleanup();if(error)reject(error);else resolve(value);}
          function onAbort(){var error=new Error('Die lokale Musik-Anfrage wurde abgebrochen.');error.name='AbortError';finish(error);}
          if(signal&&signal.aborted){onAbort();return;}
          if(signal)signal.addEventListener('abort',onAbort,{once:true});
          Promise.resolve().then(operationFactory).then(function(value){finish(null,value);},function(error){finish(error);});
        });
      }
      function publishProductionTask(studio,phase,task,detail){if(H.LiveProductionWorld)H.LiveProductionWorld.publish(studio,phase,Object.assign({},task||{},{detail:detail}));}
      function publishMusicProviderAvailability(){var api=getMusicService('generateSong'),status=api&&typeof api.getStatus==='function'?api.getStatus():null;if(!api)publishProductionTask('music','not-configured',null,'Kein verbundener KI-Audio-Provider. Lokaler Instrumental-Entwurf bleibt verfügbar.');else if(status&&status.audioReady===false)publishProductionTask('music','unavailable',null,String(status.message||'Die lokale Audio-KI ist erreichbar, aber das ausgewählte Audiomodell ist nicht bereit.'));else publishProductionTask('music','ready',null,'Musikstudio ist bereit; noch läuft kein Produktionsauftrag.');}
      function syncSongLyricsGenerationControl(preserveLabel){var button=root.querySelector('#hdms-song-lyrics-generate');if(!button)return;var api=getMusicService('generateLyrics'),status=api&&typeof api.getStatus==='function'?api.getStatus():null,busy=!!audioGenerationController||!!lyricsGenerationController;button.disabled=busy||typeof api?.generateLyrics!=='function'||!!(status&&status.lyricsReady===false);if(!busy&&!preserveLabel)button.textContent='✨ Liedtext mit KI schreiben';}
      function onMusicServicesChanged(){if(!audioGenerationController&&!lyricsGenerationController)publishMusicProviderAvailability();syncSongAudioGenerationControl();syncSongLyricsGenerationControl();}
      async function generateSongLyrics(){
        if(audioGenerationController||lyricsGenerationController){say('Im Musikstudio läuft bereits ein KI-Produktionsauftrag. Bitte schließe ihn ab oder brich ihn zuerst ab.');return;}
        var api=getMusicService('generateLyrics');
        if(typeof api?.generateLyrics!=='function'){say('Kein KI-Lyrics-Dienst verbunden. Dein eigener Liedtext bleibt bearbeitbar.');return;}
        var payload=songPayload(),status=root.querySelector('#hdms-song-status'),button=root.querySelector('#hdms-song-lyrics-generate');
        var unsupportedModeMessage=unsupportedSongCreationModeMessage(payload);
        if(unsupportedModeMessage){say(unsupportedModeMessage);return;}
        if(musicFormApprovalMissing(payload)){say('Bitte bestätige zuerst ausdrücklich den kulturellen Kontext dieser geschützten Form.');return;}
        if(!payload.prompt.trim()){say('Bitte zuerst eine Songidee beschreiben.');return;}
        if(button){button.disabled=true;button.textContent='KI schreibt …';}
        if(status)status.textContent='Der verbundene Lyrics-Dienst arbeitet …';
        var task=lyricsProductionTask=createProductionTask('music','lyrics-generation',api);
        publishProductionTask('music','preparing',task,'Songidee und verbundener Lyrics-Provider werden vorbereitet.');
        var controller=new AbortController();
        lyricsGenerationController=controller;
        syncSongAudioGenerationControl(true);syncSongLyricsGenerationControl(true);
        publishProductionTask('music','generating',task,'Der verbundene Lyrics-Dienst wurde tatsächlich aufgerufen.');
        try{
          var result=await waitForMusicProvider(function(){return api.generateLyrics(Object.assign({},payload,{signal:controller.signal}));},controller.signal);
          // A provider may resolve after the user closes the owning studio window.
          // Discard that late result instead of mutating or saving a closed project.
          if(closed||controller.signal.aborted)return;
          var lyrics=typeof result==='string'?result:result&&result.lyrics;
          if(typeof lyrics!=='string'||!lyrics.trim())throw new Error('Der Lyrics-Dienst hat keinen gültigen Liedtext zurückgegeben.');
          state.songDraft=cleanSongDraft(Object.assign({},state.songDraft,{lyrics:lyrics.slice(0,30000),lastMode:'ai-lyrics',lastGeneratedAt:new Date().toISOString()}));
          var projectSaved=save();render();bind();
          var ready=root.querySelector('#hdms-song-status');
          if(ready)ready.textContent=projectSaved
            ? 'Liedtext vom verbundenen Dienst erhalten und im Projekt gespeichert. Bitte prüfen und bearbeiten.'
            : 'Liedtext vom Dienst erhalten, aber NICHT dauerhaft gespeichert. Bitte exportiere dein Projekt, bevor du das Fenster schließt.';
          say(projectSaved
            ? 'KI-Liedtext übernommen und im Projekt gespeichert.'
            : 'KI-Liedtext empfangen, aber das Speichern ist fehlgeschlagen. Der Text bleibt im offenen Editor; bitte exportiere das Projekt.');
          publishProductionTask('music',projectSaved?'completed':'failed',task,projectSaved?'Der verbundene Lyrics-Dienst hat Text geliefert und der Projektstand wurde gespeichert.':'Lyrics wurden empfangen, aber das Speichern des Projektstands ist fehlgeschlagen.');
        }catch(error){
          if(closed||controller.signal.aborted)return;
          if(status)status.textContent='Lyrics-Generierung fehlgeschlagen: '+String(error&&error.message||error);
          say('Lyrics-Generierung fehlgeschlagen: '+String(error&&error.message||error));
          publishProductionTask('music','failed',task,'Lyrics-Generierung fehlgeschlagen: '+String(error&&error.message||error));
        }finally{
           if(lyricsGenerationController===controller)lyricsGenerationController=null;
          if(lyricsProductionTask===task)lyricsProductionTask=null;
          if(!closed){
            syncSongLyricsGenerationControl();syncSongAudioGenerationControl(true);
          }
        }
      }
      function setSongGenerationBanner(message,cancellable){
        var banner=root.querySelector('#hdms-generation-banner');
        var messageNode=root.querySelector('#hdms-generation-message');
        var cancelButton=root.querySelector('#hdms-generation-cancel');
        var hasMessage=!!String(message||'').trim();
        if(banner){banner.hidden=!hasMessage;banner.style.display=hasMessage?'block':'none';}
        if(messageNode)messageNode.textContent=hasMessage?String(message):'';
        if(cancelButton){
          cancelButton.hidden=!cancellable;
          cancelButton.disabled=!cancellable;
          cancelButton.style.display=cancellable?'':'none';
        }
      }
      var songGenerationCancelledMessage='Die lokale Song-Anfrage wurde abgebrochen. HalDo wartet nicht mehr auf das Ergebnis und übernimmt keine verspätete Audiodatei. Ein bereits gestarteter ACE-Step-Job kann auf dem Modellserver weiterlaufen.';
      function cancelSongAudioGeneration(){
        var controller=audioGenerationController;
        if(!controller||controller.signal.aborted)return;
        controller.__haldoUserCancelled=true;
        try{controller.abort();}catch(error){}
        var status=root.querySelector('#hdms-song-status');
        if(status)status.textContent=songGenerationCancelledMessage;
        setSongGenerationBanner(songGenerationCancelledMessage,false);
        publishProductionTask('music','cancelled',audioProductionTask,'Die lokale Song-Anfrage wurde abgebrochen. Ein bereits gestarteter Modelljob kann serverseitig weiterlaufen.');
      }
      async function generateSongAudio(){
        if(audioGenerationController){
          var alreadyAborted=audioGenerationController.signal.aborted;
          setSongGenerationBanner(alreadyAborted?songGenerationCancelledMessage:'Eine Songgenerierung läuft bereits. Du kannst sie oben im Musikstudio abbrechen.',!alreadyAborted);
          return;
        }
        if(lyricsGenerationController){say('Der KI-Liedtext wird noch erstellt. Bitte warte auf den Abschluss, bevor du Song-Audio startest.');return;}
        var api=getMusicService('generateSong');
        if(typeof api?.generateSong!=='function'){say('Kein KI-Audio-Dienst verbunden. Es wurde keine Simulation gestartet.');return;}
        var payload=songPayload(),button=root.querySelector('#hdms-song-generate'),status=root.querySelector('#hdms-song-status');
        var providerStatus=typeof api.getStatus==='function'?api.getStatus():null;
        if(!canGenerateSongAudio(api,payload,providerStatus)){
          var readinessMessage=songAudioReadinessMessage(api,payload,providerStatus)||'Der verbundene KI-Audio-Dienst ist noch nicht bereit.';
          if(status)status.textContent=readinessMessage;
          say(readinessMessage);
          return;
        }
        if(musicFormApprovalMissing(payload)){say('Bitte bestätige zuerst ausdrücklich den kulturellen Kontext dieser geschützten Form.');return;}
        if(!payload.prompt.trim()&&!payload.lyrics.trim()){say('Bitte eine Songidee oder einen Liedtext eingeben.');return;}
        if(payload.creationMode==='lyrics-to-song'&&!payload.lyrics.trim()){say('Für „Eigener Text zu Song“ bitte zuerst deinen Liedtext eingeben. Für „Beschreibung zu Song“ genügt deine Songidee.');return;}
        var task=audioProductionTask=createProductionTask('music','audio-generation',api);
        if(button){button.disabled=true;button.textContent='Song wird generiert …';}
        if(status)status.textContent='Der verbundene Musikdienst generiert '+(payload.durationSeconds/60).toFixed(1)+' Minuten Audio. Die Erzeugung kann mehrere Minuten dauern; das Fenster bitte geöffnet lassen.';
        publishProductionTask('music','preparing',task,'Songdaten und verbundener Audio-Provider werden vorbereitet.');
        var controller=new AbortController();
        audioGenerationController=controller;
        syncSongLyricsGenerationControl(true);syncSongAudioGenerationControl(true);
        publishProductionTask('music','generating',task,'Der verbundene Musikdienst erzeugt Audio für '+(payload.durationSeconds/60).toFixed(1)+' Minuten.');
        setSongGenerationBanner('Song wird generiert. Du kannst die lokale Anfrage jederzeit abbrechen; ein bereits gestarteter ACE-Step-Job kann auf dem Modellserver weiterlaufen.',true);
        try{
          var result=await waitForMusicProvider(function(){return api.generateSong(Object.assign({},payload,{signal:controller.signal}));},controller.signal);
          // Ignore delayed provider responses once the owning window has closed.
          if(closed||controller.signal.aborted)return;
          var blob=result&& (result.audioBlob||result.audio);
          if(!blob&&result&&result.audioUrl){
            var audioUrl=new URL(result.audioUrl,window.location.href);
            if(audioUrl.origin!==window.location.origin)throw new Error('Audio-URL muss aus dem gleichen HalDo-Origin stammen.');
            var response=await fetch(audioUrl.href,{credentials:'same-origin',redirect:'error',signal:controller.signal});
            if(closed||controller.signal.aborted){
              try{if(response.body)await response.body.cancel();}catch(cancelError){}
              return;
            }
            if(!response.ok)throw new Error('Generierte Audiodatei konnte nicht geladen werden ('+response.status+').');
            var finalAudioUrl=new URL(response.url||audioUrl.href,window.location.href);
            if(finalAudioUrl.origin!==window.location.origin)throw new Error('Die geladene Audiodatei wurde auf einen fremden Origin umgeleitet.');
            var maxAudioBytes=MAX_AUDIO_ASSET_BYTES,contentLength=response.headers.get('content-length');
            if(contentLength!==null&&Number(contentLength)>maxAudioBytes){
              try{if(response.body)await response.body.cancel();}catch(cancelError){}
              throw new Error('Audiodatei zu groß: maximal 20 MiB pro Import.');
            }
            if(!response.body||typeof response.body.getReader!=='function')throw new Error('Sicherer Audio-Download wird von diesem Browser nicht unterstützt.');
            var audioReader=response.body.getReader(),audioChunks=[],audioByteLength=0,audioPart;
            while(true){
              audioPart=await audioReader.read();
              if(closed||controller.signal.aborted){
                try{await audioReader.cancel();}catch(cancelError){}
                return;
              }
              if(audioPart.done)break;
              audioByteLength+=audioPart.value.byteLength;
              if(audioByteLength>maxAudioBytes){
                try{await audioReader.cancel();}catch(cancelError){}
                throw new Error('Audiodatei zu groß: maximal 20 MiB pro Import.');
              }
              audioChunks.push(audioPart.value);
            }
            if(audioByteLength<44)throw new Error('Die Audiodatei ist leer oder beschädigt.');
            blob=new Blob(audioChunks,{type:result.mimeType||response.headers.get('content-type')||''});
          }
          if(blob instanceof ArrayBuffer||ArrayBuffer.isView(blob))blob=new Blob([blob],{type:result.mimeType||'audio/wav'});
          if(!(blob instanceof Blob))throw new Error('Der Musikdienst muss audioBlob/audio oder eine gleich-origin audioUrl zurückgeben.');
          var mime=String(result.mimeType||blob.type||'');
          if(!mime.toLowerCase().startsWith('audio/'))throw new Error('Der Musikdienst hat kein Audio-MIME-Format zurückgegeben.');
          if(!String(blob.type||'').toLowerCase().startsWith('audio/'))blob=new Blob([blob],{type:mime});
          var ext=mime.indexOf('wav')>=0?'wav':mime.indexOf('mpeg')>=0?'mp3':mime.indexOf('ogg')>=0?'ogg':mime.indexOf('mp4')>=0?'m4a':'webm';
          var filename=String(result.fileName||('HalDo-KI-Song-'+Date.now()+'.'+ext)).replace(/[^a-zA-Z0-9._-]/g,'-').slice(0,100);
          setSongGenerationBanner('Audio ist eingetroffen. HalDo speichert die Datei jetzt lokal in der Audio-Bibliothek und im Arrangement.',false);
          var assetId=await importAudioFile(new File([blob],filename,{type:mime}),{addToArrangement:true,arrangementBar:0});
          if(closed||controller.signal.aborted)return;
          if(!assetId)throw new Error('Audio wurde nicht übernommen. Bitte die Importgrenzen (20 MiB / 10 Minuten) prüfen.');
          state.songDraft=cleanSongDraft(Object.assign({},state.songDraft,{lastMode:'ai-audio',lastGeneratedAt:new Date().toISOString(),lastGeneratedAudioAssetId:assetId}));
          tab='arrangement';state.selected='arrangement';
          var projectSaved=save();render();bind();
          if(projectSaved){
            say('Generierter Song lokal gespeichert und in das Arrangement eingefügt.');
            publishProductionTask('music','completed',task,'Generierte Audio-Datei wurde decodiert, lokal gespeichert und ins Arrangement übernommen.');
          }else{
            var metadataSaveMessage='Audio wurde ins Arrangement importiert, aber der KI-Produktionsstatus konnte nicht dauerhaft gespeichert werden. Bitte exportiere dein Projekt.';
            var currentStatus=root.querySelector('#hdms-status');
            if(currentStatus)currentStatus.textContent=metadataSaveMessage;
            publishProductionTask('music','failed',task,'Der Audio-Clip wurde importiert; der zusätzliche KI-Produktionsstatus konnte nicht gespeichert werden. Projekt bitte exportieren.');
          }
        }catch(error){
          if(closed)return;
          if(controller.signal.aborted){
            if(controller.__haldoUserCancelled){
              var cancelledStatus=root.querySelector('#hdms-song-status');
              if(cancelledStatus)cancelledStatus.textContent=songGenerationCancelledMessage;
              setSongGenerationBanner(songGenerationCancelledMessage,false);
            }
            return;
          }
          var generationErrorMessage='Song-Generierung fehlgeschlagen: '+String(error&&error.message||error);
          if(status)status.textContent=generationErrorMessage;
          say(generationErrorMessage);
          publishProductionTask('music','failed',task,generationErrorMessage);
        }finally{
           if(audioGenerationController===controller)audioGenerationController=null;
          if(audioProductionTask===task)audioProductionTask=null;
          if(controller.__haldoUserCancelled){
            setSongGenerationBanner(songGenerationCancelledMessage,false);
          }else{
            setSongGenerationBanner('',false);
          }
          if(!closed){
            var activeButton=root.querySelector('#hdms-song-generate');if(activeButton)activeButton.textContent='🎵 Song-Audio generieren';
            syncSongAudioGenerationControl(true);syncSongLyricsGenerationControl();
          }
        }
      }
      function syncSongAudioGenerationControl(preserveStatus){
        var button=root.querySelector('#hdms-song-generate');
        if(!button)return;
        var api=getMusicService('generateSong');
        var status=api&&typeof api.getStatus==='function'?api.getStatus():null;
        var draft=state.songDraft||cleanSongDraft(null);
        var busy=!!audioGenerationController||!!lyricsGenerationController;
        var canGenerate=!busy&&canGenerateSongAudio(api,draft,status);
        var note=songAudioReadinessMessage(api,draft,status);
        button.disabled=!canGenerate;
        button.title=note;
        var message=root.querySelector('#hdms-song-status');
        if(message&&!preserveStatus){
          if(lyricsGenerationController)message.textContent='Der verbundene KI-Lyrics-Dienst erstellt gerade deinen Liedtext.';
          else if(audioGenerationController)message.textContent='Der verbundene Musikdienst generiert gerade dein Audio.';
          else if(note)message.textContent=note;
          else if(!canGenerate)message.textContent='Kein KI-Audio-Backend verbunden. Die KI-Taste bleibt gesperrt; den lokalen Instrumental-Entwurf kannst du trotzdem bauen.';
          else message.textContent='KI-Audio-Generator bereit.';
        }
      }
      function bind(){
        var musicAiCheck=panel.querySelector('[data-music-ai-check]');
        if(musicAiCheck)musicAiCheck.addEventListener('click',async function(){
          var bridge=window.HalDoServices&&window.HalDoServices.musicLocal;
          var urlInput=panel.querySelector('[data-music-ai-url]');
          var detail=panel.querySelector('[data-music-ai-detail]');
          musicAiCheck.disabled=true;musicAiCheck.textContent='Verbindung wird geprüft …';
          try{
            if(!bridge||typeof bridge.setBaseUrl!=='function'||typeof bridge.checkConnection!=='function')throw new Error('Lokaler HalDo Music AI Adapter ist nicht geladen.');
            if(urlInput)bridge.setBaseUrl(urlInput.value);
            var connection=await bridge.checkConnection();
            if(detail)detail.textContent=connection.message||(
              connection.audioReady
                ?(connection.lyricsReady?'Audio- und Lyrics-KI sind verbunden.':'Audio-KI ist verbunden; der separate Lyrics-Dienst ist noch nicht bereit.')
                :connection.lyricsReady?'Lyrics-Dienst ist verbunden; ACE-Step Audio-KI ist noch nicht bereit.'
                :'Lokale Musik-KI-Dienste sind noch nicht bereit.'
            );
            say(connection.message||(
              connection.audioReady?'Lokale ACE-Step Audio-KI Verbindung erfolgreich geprüft.':
              connection.lyricsReady?'Lokaler Lyrics-Dienst erreichbar; Audio-KI noch nicht verbunden.':
              'Lokale Musik-KI-Dienste sind nicht erreichbar.'
            ));
          }catch(error){
            if(detail)detail.textContent=String(error&&error.message||error);
            say('Music AI Verbindung: '+String(error&&error.message||error));
          }finally{
            render();bind();publishMusicProviderAvailability();
          }
        });
        var loadLanguageModelButton=panel.querySelector('[data-music-ai-lm-load]');
        if(loadLanguageModelButton)loadLanguageModelButton.addEventListener('click',async function(){
          var bridge=window.HalDoServices&&window.HalDoServices.musicLocal;
          var modelSelect=panel.querySelector('[data-music-ai-lm-model]');
          var statusNode=panel.querySelector('[data-music-ai-lm-status]');
          var selectedModel=String(modelSelect&&modelSelect.value||'').trim();
          loadLanguageModelButton.disabled=true;
          loadLanguageModelButton.textContent='5Hz-Modell wird heruntergeladen / geladen …';
          if(statusNode)statusNode.textContent='ACE-Step initialisiert das 5Hz-Language-Model. Das kann abhängig von Modellgröße, Download und GPU einige Zeit dauern.';
          try{
            if(!bridge||typeof bridge.loadLanguageModel!=='function')throw new Error('Der lokale HalDo Music AI Adapter unterstützt das Laden des 5Hz-Modells noch nicht.');
            if(!selectedModel)throw new Error('Bitte wähle ein 5Hz-Language-Model aus.');
            var ready=await bridge.loadLanguageModel({lmModel:selectedModel});
            if(!ready||!ready.llmReady||ready.loadedLmModel!==selectedModel){
              throw new Error('Der Bridge-Healthcheck bestätigt das ausgewählte 5Hz-Modell noch nicht.');
            }
            say('ACE-Step 5Hz-Language-Model '+selectedModel+' wurde geladen und vom Healthcheck bestätigt. Der Sample-Modus ist jetzt bereit.');
          }catch(error){
            var message=String(error&&error.message||error);
            if(statusNode)statusNode.textContent=message;
            say('5Hz-Language-Model: '+message);
          }finally{
            render();bind();
          }
        });
        var livingAvatarButton=panel.querySelector('[data-living-avatar-open]');
        if(livingAvatarButton)livingAvatarButton.addEventListener('click',function(){
          var avatar=H.LivingAvatar,photoLibrary=H.PersonalPhotoLibrary;
          if(!avatar||typeof avatar.open!=='function'||!photoLibrary||typeof photoLibrary.select!=='function'){
            say('Der gemeinsame HalDo-Foto-Avatar oder die persönliche Fotobibliothek ist nicht verfügbar.');
            return;
          }
          var currentArtistPhoto=typeof photoLibrary.getForApp==='function'?photoLibrary.getForApp('music-studio'):photoLibrary.getAsset(state.artistPhotoId);
          var activeArtistPhotoId=currentArtistPhoto&&currentArtistPhoto.id||state.artistPhotoId;
          var selected=typeof photoLibrary.selectForApp==='function'
            ?photoLibrary.selectForApp('music-studio',activeArtistPhotoId)
            :(typeof photoLibrary.select==='function'?photoLibrary.select(activeArtistPhotoId):null);
          if(!selected){say('Das ausgewählte Künstlerporträt konnte nicht geladen werden.');return;}
          try{
            var artist=collectArtistProfile();
            if(typeof avatar.setState==='function')avatar.setState('idle');
            avatar.open(artist.avatarMode,{appId:'music-studio'});
            say('Dein persönlicher Foto-Avatar wurde mit dem Musikstudio-Porträt geöffnet.');
          }catch(error){say('HalDo Foto-Avatar konnte nicht geöffnet werden: '+String(error&&error.message||error));}
        });
        var artistPhoto=panel.querySelector('[data-artist-photo]');
        if(artistPhoto)artistPhoto.addEventListener('change',function(){
          var value=String(artistPhoto.value||'');
          if(['portrait','side-profile','selfie','three-quarter-profile'].indexOf(value)<0)return;
          state.artistPhotoId=value;
          var photoLibrary=H.PersonalPhotoLibrary;
          if(photoLibrary&&typeof photoLibrary.selectForApp==='function')photoLibrary.selectForApp('music-studio',value);
          save();render();bind();say('Persönliches HalDo-Künstlerporträt aktualisiert; die Live-Avatar-Bühne verwendet dasselbe Foto.');
        });
        var profileApply=panel.querySelector('#hdms-song-profile-apply');
        if(profileApply)profileApply.addEventListener('click',function(){
          var draft=collectSongDraft(),profile=draft.profile,preset=SONG_PROFILE_PRESETS[profile];
          if(profile==='custom'){
            if(!state.customSongProfile){say('Speichere zuerst ein eigenes Bearbeitungsprofil.');return;}
            preset=state.customSongProfile;
          }
          if(preset)state.songDraft=cleanSongDraft(Object.assign({},draft,preset,{profile:profile}));
          else state.songDraft=cleanSongDraft(Object.assign({},draft,{profile:'auto'}));
          if(!save()){say('Profil konnte nicht dauerhaft angewendet werden.');return;}
          render();bind();say(profile==='custom'?'Eigenes Bearbeitungsprofil angewendet.':profile==='auto'?'Freies / automatisches Profil aktiviert.':'Bearbeitungsprofil angewendet. Du kannst alle Werte weiter verändern.');
        });
        var profileSave=panel.querySelector('#hdms-song-profile-save');
        if(profileSave)profileSave.addEventListener('click',function(){
          var draft=collectSongDraft(),name=panel.querySelector('[data-song-profile-name]');
          state.customSongProfile=cleanSongProfile(Object.assign({},draft,{name:name?name.value:'Mein Klangprofil'}));
          state.songDraft=cleanSongDraft(Object.assign({},draft,{profile:'custom'}));
          if(!save()){say('Eigenes Profil konnte nicht gespeichert werden. Der bisherige Stand blieb erhalten.');return;}
          render();bind();say('Eigenes Bearbeitungsprofil gespeichert: '+state.customSongProfile.name+'.');
        });
        panel.querySelectorAll('[data-artist-profile-field]').forEach(function(el){
          function update(){
            collectArtistProfile();
            var saved=save(),status=panel.querySelector('[data-artist-profile-status]');
            if(status)status.textContent=saved?'Künstlerprofil gespeichert.':'Speichern fehlgeschlagen: Bitte Projekt exportieren, bevor du das Fenster schließt.';
          }
          el.addEventListener('input',update);el.addEventListener('change',update);
        });
        panel.querySelectorAll('[data-song-field]').forEach(function(el){
          function update(){
            var key=el.getAttribute('data-song-field');
            collectSongDraft();
            syncSongAudioGenerationControl();
            if(key==='regionalForm'){
              state.songDraft.culturalApprovalForm='';
              save();render();bind();return;
            }
            if(key==='language'){
              save();render();bind();return;
            }
            save();
          }
          el.addEventListener('input',update);el.addEventListener('change',update);
        });
        var culturalApprovalInput=panel.querySelector('[data-song-cultural-approval]');
        if(culturalApprovalInput)culturalApprovalInput.addEventListener('change',function(){collectSongDraft();save();});
        panel.querySelectorAll('[data-song-instrument]').forEach(function(el){el.addEventListener('change',function(){
          collectSongDraft();save();
          var planNode=panel.querySelector('[data-local-synth-plan]');
          if(planNode){
            var localPlan=buildLocalTonePlan(state.songDraft);
            planNode.setAttribute('data-local-lead-family',localPlan.lead.family);
            planNode.setAttribute('data-local-lead-instrument',localPlan.lead.instrumentId);
            planNode.setAttribute('data-local-chords-family',localPlan.chords.family);
            planNode.setAttribute('data-local-chords-instrument',localPlan.chords.instrumentId);
            planNode.setAttribute('data-local-bass-family',localPlan.bass.family);
            planNode.setAttribute('data-local-percussion-kind',localPlan.percussion.kind);
            planNode.setAttribute('data-local-percussion-instrument',localPlan.percussion.instrumentId);
            planNode.textContent='Lokale HalDo-Synthese-Näherung · '+localTonePlanText(localPlan)+'. Die Instrumentauswahl verändert hier Filter, Hüllkurve und Klangwellenform; authentische Originalsamples sind nicht enthalten.';
          }
        });});
        var instrumentSearch=panel.querySelector('[data-song-instrument-search]');
        var instrumentRegion=panel.querySelector('[data-song-instrument-region]');
        function filterSongInstruments(){
          var query=String(instrumentSearch&&instrumentSearch.value||'').trim().toLocaleLowerCase();
          var region=String(instrumentRegion&&instrumentRegion.value||'');
          panel.querySelectorAll('[data-instrument-option]').forEach(function(label){
            var matchesText=!query||String(label.getAttribute('data-instrument-search-text')||'').indexOf(query)>=0;
            var matchesRegion=!region||label.getAttribute('data-instrument-region')===region;
            label.hidden=!(matchesText&&matchesRegion);
          });
        }
        if(instrumentSearch)instrumentSearch.addEventListener('input',filterSongInstruments);
        if(instrumentRegion)instrumentRegion.addEventListener('change',filterSongInstruments);
        var lyricsGenerate=root.querySelector('#hdms-song-lyrics-generate');if(lyricsGenerate)lyricsGenerate.addEventListener('click',generateSongLyrics);
        var cancelSongGenerate=root.querySelector('#hdms-generation-cancel');if(cancelSongGenerate)cancelSongGenerate.onclick=cancelSongAudioGeneration;
        var songGenerate=root.querySelector('#hdms-song-generate');if(songGenerate)songGenerate.addEventListener('click',generateSongAudio);
        var localSong=root.querySelector('#hdms-song-local');if(localSong)localSong.addEventListener('click',buildLocalInstrumental);
        var songClear=root.querySelector('#hdms-song-clear');if(songClear)songClear.addEventListener('click',function(){state.songDraft=cleanSongDraft(null);save();render();bind();say('Songentwurf zurückgesetzt.');});
        panel.querySelectorAll('[data-arrangement-bar]').forEach(function(el){el.addEventListener('change',function(){var i=Number(el.dataset.arrangementBar),id=el.value;state.arrangement[i]=patternById(id)?id:null;if(!save()){render();bind();return;}say('Arrangement-Takt '+(i+1)+' aktualisiert.');});});
        var arrangementPrev=root.querySelector('#hdms-arrangement-page-prev');if(arrangementPrev)arrangementPrev.addEventListener('click',function(){if(arrangementPage<=0)return;arrangementPage--;render();bind();});
        var arrangementNext=root.querySelector('#hdms-arrangement-page-next');if(arrangementNext)arrangementNext.addEventListener('click',function(){var last=Math.max(0,Math.ceil(state.arrangement.length/ARRANGEMENT_PAGE_BARS)-1);if(arrangementPage>=last)return;arrangementPage++;render();bind();});
        var addArrangementBars=root.querySelector('#hdms-arrangement-add-bars');if(addArrangementBars)addArrangementBars.addEventListener('click',function(){var previous=state.arrangement.slice(),nextLength=Math.min(maxArrangementBarsForTempo(state.bpm),previous.length+ARRANGEMENT_BAR_STEP);if(nextLength<=previous.length)return;var added=nextLength-previous.length;state.arrangement=previous.concat(Array(added).fill(null));arrangementPage=Math.max(0,Math.ceil(state.arrangement.length/ARRANGEMENT_PAGE_BARS)-1);if(!save()){state.arrangement=previous;render();bind();return;}render();bind();say(added+' Takte hinzugefügt · '+state.arrangement.length+' Takte insgesamt.');});
        var removeArrangementBars=root.querySelector('#hdms-arrangement-remove-bars');if(removeArrangementBars)removeArrangementBars.addEventListener('click',function(){if(!arrangementTailIsEmpty()){say('Die letzten 8 Takte sind nicht leer und bleiben erhalten.');return;}var previous=state.arrangement.slice();state.arrangement=previous.slice(0,Math.max(MIN_ARRANGEMENT_BARS,previous.length-ARRANGEMENT_BAR_STEP));arrangementPage=Math.min(arrangementPage,Math.max(0,Math.ceil(state.arrangement.length/ARRANGEMENT_PAGE_BARS)-1));if(!save()){state.arrangement=previous;render();bind();return;}render();bind();say('8 leere Takte entfernt · '+state.arrangement.length+' Takte bleiben.');});
        var fillArrangement=root.querySelector('#hdms-arrangement-fill');if(fillArrangement)fillArrangement.addEventListener('click',function(){var previous=state.arrangement.slice();state.arrangement=previous.map(function(){return state.activePatternId;});if(!save()){state.arrangement=previous;render();bind();return;}render();bind();say('Aktives Pattern auf alle '+state.arrangement.length+' Takte verteilt.');});
        var clearArrangement=root.querySelector('#hdms-arrangement-clear');
        if(clearArrangement){
          clearArrangement.addEventListener('click',function(event){
            event.preventDefault();
            root.dataset.hdmsArrangementClearClickCount=String(
              Number(root.dataset.hdmsArrangementClearClickCount||0)+1
            );
            var previous=state.arrangement.slice();
            state.arrangement=previous.map(function(){return null;});
            if(!save()){
              state.arrangement=previous;
              render();bind();
              return;
            }
            render();bind();
            say('Arrangement-Timeline geleert.');
          });
          clearArrangement.dataset.hdmsArrangementClearBound='true';
        }
        var patternSelect=root.querySelector('#hdms-pattern-select');
        if(patternSelect)patternSelect.addEventListener('change',function(){switchPattern(this.value);});
        var newPattern=root.querySelector('#hdms-pattern-new');if(newPattern)newPattern.addEventListener('click',function(){createPattern(false);});
        var duplicatePattern=root.querySelector('#hdms-pattern-duplicate');if(duplicatePattern)duplicatePattern.addEventListener('click',function(){createPattern(true);});
        var deletePatternBtn=root.querySelector('#hdms-pattern-delete');if(deletePatternBtn)deletePatternBtn.addEventListener('click',deletePattern);
        var renamePatternBtn=root.querySelector('#hdms-pattern-rename');if(renamePatternBtn)renamePatternBtn.addEventListener('click',renamePattern);
        panel.querySelectorAll('[data-track]').forEach(function(b){b.addEventListener('click',function(){var x=state.tracks[b.dataset.track],i=Number(b.dataset.step);x.steps[i]=!x.steps[i];save();render();bind();});});
        panel.querySelectorAll('[data-piano-step]').forEach(function(el){el.addEventListener('click',function(){var stepNo=Number(el.dataset.pianoStep),pitch=Number(el.dataset.pianoNote),at=state.pianoNotes.findIndex(function(n){return n.step===stepNo&&n.note===pitch;});if(at>=0)state.pianoNotes.splice(at,1);else state.pianoNotes.push({step:stepNo,note:pitch,velocity:.78,duration:.22});state.tracks.piano.steps[stepNo]=state.pianoNotes.some(function(n){return n.step===stepNo;});save();render();bind();});});
        panel.querySelectorAll('[data-vol]').forEach(function(el){el.addEventListener('input',function(){state.tracks[el.dataset.vol].vol=Number(el.value)/100;if(graph)syncGraph(graph);save();});});
        panel.querySelectorAll('[data-pan]').forEach(function(el){el.addEventListener('input',function(){state.tracks[el.dataset.pan].pan=Number(el.value)/100;if(graph)syncGraph(graph);save();});});
        panel.querySelectorAll('[data-mute]').forEach(function(el){el.addEventListener('click',function(){var x=state.tracks[el.dataset.mute];x.mute=!x.mute;save();render();bind();if(graph)syncGraph(graph);});});
        panel.querySelectorAll('[data-solo]').forEach(function(el){el.addEventListener('click',function(){var x=state.tracks[el.dataset.solo];x.solo=!x.solo;save();render();bind();if(graph)syncGraph(graph);});});
        ['master','reverb','delay'].forEach(function(k){var el=panel.querySelector('[data-'+k+']');if(el)el.addEventListener('input',function(){state[k]=Number(el.value)/100;if(graph)syncGraph(graph);save();});});
        var micStart=panel.querySelector('#hdms-mic-record');
        var micStop=panel.querySelector('#hdms-mic-stop');
        var micCancel=panel.querySelector('#hdms-mic-cancel');
        if(micStart)micStart.addEventListener('click',startMicrophoneRecording);
        if(micStop)micStop.addEventListener('click',function(){stopMicrophoneRecording(false);});
        if(micCancel)micCancel.addEventListener('click',function(){stopMicrophoneRecording(true);});
        if(mediaRecorder&&mediaRecorder.state!=='inactive')updateMicrophoneUi('recording','Aufnahme läuft. Deine Mikrofonspur bleibt auf diesem Gerät.');
        var audioImport=panel.querySelector('#hdms-audio-import-trigger'),audioFile=panel.querySelector('#hdms-audio-file');
        if(audioImport&&audioFile)audioImport.addEventListener('click',function(){audioFile.click();});
        if(audioFile)audioFile.addEventListener('change',function(){var file=this.files&&this.files[0];this.value='';if(file)importAudioFile(file);});
        panel.querySelectorAll('[data-audio-play]').forEach(function(el){el.addEventListener('click',function(){playAsset(el.getAttribute('data-audio-play'));});});
        panel.querySelectorAll('[data-audio-download]').forEach(function(el){el.addEventListener('click',function(){downloadAudioAsset(el.getAttribute('data-audio-download'));});});
        panel.querySelectorAll('[data-audio-add]').forEach(function(el){el.addEventListener('click',function(){addAudioClip(el.getAttribute('data-audio-add'));});});
        panel.querySelectorAll('[data-clip-remove]').forEach(function(el){el.addEventListener('click',function(){removeAudioClip(el.getAttribute('data-clip-remove'));});});
         panel.querySelectorAll('[data-clip-bar]').forEach(function(el){el.addEventListener('change',function(){var clip=state.audioClips.find(function(c){return c.id===el.getAttribute('data-clip-bar');});if(clip){var previous=clip.bar,previousPage=arrangementPage,requested=Math.floor(Number(el.value)||1)-1;clip.bar=Math.max(0,Math.min(state.arrangement.length-1,requested));if(getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05){clip.bar=previous;el.value=String(previous+1);say('Diese Clipposition würde den Arrangement-Mix über 10 Minuten verlängern. Die vorherige Position bleibt erhalten.');return;}if(!save()){clip.bar=previous;el.value=String(previous+1);return;}var nextPage=Math.floor(clip.bar/ARRANGEMENT_PAGE_BARS),label=el.parentElement&&el.parentElement.querySelector('.hdms-muted');if(label)label.textContent=' · Takt '+(clip.bar+1);if(nextPage!==previousPage){arrangementPage=nextPage;window.setTimeout(function(){if(isWindowActive()&&tab==='arrangement'){render();bind();}},0);}say('Audio-Clip auf Takt '+(clip.bar+1)+' verschoben.');}});});
        panel.querySelectorAll('[data-clip-gain]').forEach(function(el){el.addEventListener('input',function(){var clip=state.audioClips.find(function(c){return c.id===el.getAttribute('data-clip-gain');});if(clip){clip.gain=Math.max(0,Math.min(1,Number(el.value)/100));save();}});});
        panel.querySelectorAll('[data-clip-pan]').forEach(function(el){el.addEventListener('input',function(){var clip=state.audioClips.find(function(c){return c.id===el.getAttribute('data-clip-pan');});if(clip){clip.pan=Math.max(-1,Math.min(1,Number(el.value)/100));save();}});});
        panel.querySelectorAll('[data-clip-trim-start]').forEach(function(el){el.addEventListener('change',function(){var clip=state.audioClips.find(function(c){return c.id===el.getAttribute('data-clip-trim-start');}),asset=clip&&state.audioAssets.find(function(a){return a.id===clip.assetId;});if(!clip||!asset)return;var duration=Math.max(.01,Number(asset.duration)||.01),previousStart=clip.trimStart,previousEnd=clip.trimEnd;clip.trimStart=Math.max(0,Math.min(duration-.01,Number(el.value)||0));if(clip.trimEnd<=clip.trimStart)clip.trimEnd=Math.min(duration,clip.trimStart+.01);if(getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05){clip.trimStart=previousStart;clip.trimEnd=previousEnd;el.value=String(previousStart);say('Dieser Startschnitt würde den Arrangement-Mix über 10 Minuten verlängern. Der vorherige Schnitt bleibt erhalten.');return;}if(!save()){clip.trimStart=previousStart;clip.trimEnd=previousEnd;el.value=String(previousStart);return;}say('Audio-Clip-Startschnitt gespeichert.');});});
        panel.querySelectorAll('[data-clip-trim-end]').forEach(function(el){el.addEventListener('change',function(){var clip=state.audioClips.find(function(c){return c.id===el.getAttribute('data-clip-trim-end');}),asset=clip&&state.audioAssets.find(function(a){return a.id===clip.assetId;});if(!clip||!asset)return;var duration=Math.max(.01,Number(asset.duration)||.01),previousEnd=clip.trimEnd;clip.trimEnd=Math.max(clip.trimStart+.01,Math.min(duration,Number(el.value)||duration));if(getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05){clip.trimEnd=previousEnd;el.value=String(previousEnd);say('Dieser Endschnitt würde den Arrangement-Mix über 10 Minuten verlängern. Der vorherige Schnitt bleibt erhalten.');return;}if(!save()){clip.trimEnd=previousEnd;el.value=String(previousEnd);return;}say('Audio-Clip-Endschnitt gespeichert.');});});
        var ex=panel.querySelector('#hdms-export');if(ex)ex.addEventListener('click',exportWav);
        var midi=panel.querySelector('#hdms-midi-export');if(midi)midi.addEventListener('click',exportMidi);
      }
      root.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){
        if(tab==='audio'&&b.dataset.tab!=='audio'&&(recordingStarting||mediaRecorder&&mediaRecorder.state!=='inactive'))stopMicrophoneRecording(false);
        if(tab==='song')collectSongDraft();
        tab=b.dataset.tab;state.selected=tab;save();render();bind();
      });});
      root.querySelector('#hdms-project-name').addEventListener('change',function(){state.projectName=String(this.value||'Mein HalDo Projekt').trim().slice(0,80)||'Mein HalDo Projekt';this.value=state.projectName;save();});
      root.querySelector('#hdms-project-export').addEventListener('click',exportProject);
      var projectFile=root.querySelector('#hdms-project-file');
      root.querySelector('#hdms-project-import-trigger').addEventListener('click',function(){projectFile.click();});
      projectFile.addEventListener('change',function(){if(this.files&&this.files[0])importProjectFile(this.files[0]);this.value='';});
      var portableExport=root.querySelector('#hdms-portable-export');
      if(portableExport)portableExport.addEventListener('click',exportPortableProject);
      var portableImport=root.querySelector('#hdms-portable-import-trigger');
      var portableFile=root.querySelector('#hdms-portable-file');
      if(portableImport&&portableFile)portableImport.addEventListener('click',function(){portableFile.click();});
      var portableCancel=root.querySelector('#hdms-portable-cancel');
      if(portableCancel)portableCancel.addEventListener('click',cancelActiveZipTask);
      if(portableFile)portableFile.addEventListener('change',function(){var file=this.files&&this.files[0];this.value='';if(file)importPortableProjectFile(file);});
      root.querySelector('#hdms-bpm').addEventListener('change',function(){var previous=state.bpm,next=Math.max(40,Math.min(240,Number(this.value)||110));state.bpm=next;if(getArrangementDurationSeconds()>MAX_SONG_DURATION_SECONDS+.05){state.bpm=previous;this.value=previous;say('Dieses Tempo würde die vorhandene Anordnung über 10 Minuten verlängern. Entferne zuerst Takte oder kürze/verschiebe Audio-Clips.');return;}this.value=state.bpm;save();refreshArrangementTempoUi();});
      root.querySelector('#hdms-bars').addEventListener('change',function(){state.bars=Number(this.value);save();});
      playBtn.addEventListener('click',function(){if(playing)stop();else start();});
      root.querySelector('#hdms-stop').addEventListener('click',stop);
      root.querySelector('#hdms-clear').addEventListener('click',function(){TRACKS.forEach(function(t){state.tracks[t.id].steps.fill(false);});state.pianoNotes=[];save();render();bind();say('Aktives Pattern geleert.');});
      root.querySelector('#hdms-demo').addEventListener('click',function(){
        var patterns={kick:[0,4,8,12],snare:[4,12],hat:[0,2,4,6,8,10,12,14],bass:[0,8],chords:[0,6,10],lead:[2,5,9,13],vocal:[7,15],piano:[0,4,8,12]};
        state.pianoNotes=[{step:0,note:60,velocity:.72,duration:.3},{step:4,note:64,velocity:.72,duration:.3},{step:8,note:67,velocity:.72,duration:.3},{step:12,note:72,velocity:.72,duration:.3}];
        TRACKS.forEach(function(t){state.tracks[t.id].steps.fill(false);(patterns[t.id]||[]).forEach(function(i){state.tracks[t.id].steps[i]=true;});});save();render();bind();say('Groove-Vorlage erstellt. Passe sie im Sequencer an.');
      });
      render();bind();
      publishMusicProviderAvailability();
      window.addEventListener('haldo:services:changed',onMusicServicesChanged);
      /* Expose readiness only after the first real render and all UI event handlers are bound. */
      root.setAttribute('data-hdms-ready','true');
      /* Clean up audio/timers when the owning desktop window is actually removed. */
      if(typeof MutationObserver==='function'&&win){observer=new MutationObserver(function(){if(!win.isConnected&&!closed){closed=true;if(lyricsGenerationController){var pendingLyricsGeneration=lyricsGenerationController;try{pendingLyricsGeneration.abort();}catch(error){}if(H.LiveProductionWorld)H.LiveProductionWorld.publish('music','interrupted',Object.assign({},lyricsProductionTask||{},{detail:'Die lokale Lyrics-Anfrage wurde beim Schließen des Studios unterbrochen.'}));}if(audioGenerationController){var pendingAudioGeneration=audioGenerationController;try{pendingAudioGeneration.abort();}catch(error){}if(!pendingAudioGeneration.__haldoUserCancelled&&H.LiveProductionWorld)H.LiveProductionWorld.publish('music','interrupted',Object.assign({},audioProductionTask||{},{detail:'Die lokale Song-Anfrage wurde beim Schließen des Studios unterbrochen; ein bereits gestarteter Modelljob kann serverseitig weiterlaufen.'}));}window.removeEventListener('haldo:services:changed',onMusicServicesChanged);cancelActiveZipTask();cancelMicrophoneRecording();stop();stopAssetPreview();if(observer)observer.disconnect();}});observer.observe(document.body,{childList:true,subtree:true});}
    },80);
  }
  H.MusicStudio={__nativePro:true,open:open};
  H['music-studio']=H.MusicStudio;
  console.info('HalDo Musik Studio Pro Max Professional: native module registered.');
})();