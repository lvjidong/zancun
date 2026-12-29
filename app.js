'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const official = {
 city:'https://www.shangqiu.gov.cn/', gov:'https://www.hnzwfw.gov.cn/',
 weather:'https://henan.weather.com.cn/shangqiu/', price:'https://scs.moa.gov.cn/',
 farm:'https://www.moa.gov.cn/', office:'https://www.hnzwfw.gov.cn/portal/guide/D1AE4A94FB70279967B02FDC81A6D64B?region=411400000000'
};
const services=[
 {id:'news',icon:'📰',title:'听新闻',desc:'村里新鲜事',keys:'新闻 村 乡村 消息 停电 停水 修路 通知 商丘 事件'},
 {id:'market',icon:'🥬',title:'查物价',desc:'蔬菜、猪肉、鸡蛋',keys:'买菜 物价 猪肉 鸡蛋 蔬菜 苹果 白菜 面粉 食用油 菜价 零售'},
 {id:'grain',icon:'🌾',title:'查粮价',desc:'小麦、玉米、花生',keys:'小麦 玉米 花生 大豆 粮食 粮价 粮收购 农产品 卖粮'},
 {id:'office',icon:'🏦',title:'去办事',desc:'银行、政府上班时间',keys:'银行 政府 上班 下班 营业 工作时间 办事 邮局 派出所 政务 存钱 取钱'},
 {id:'farm',icon:'🌱',title:'学种地',desc:'农技、种植知识',keys:'农技 种地 种植 冬小麦 病虫害 叶子 发黄 施肥 播种 农业'},
 {id:'supplies',icon:'🚜',title:'找农资',desc:'种子、化肥、农机',keys:'农资 农机 农药 化肥 种子 拖拉机 收割机 维修 产品'},
 {id:'weather',icon:'🌤️',title:'看天气',desc:'出门下地早知道',keys:'天气 下雨 雨 雪 大风 气温 温度 降温 寒潮 明天 气象'},
 {id:'policy',icon:'📜',title:'惠农政策',desc:'补贴、医保、养老',keys:'补贴 政策 惠农 医保 社保 养老 保险 低保'}
];
const articles=[
 {icon:'📺',county:'商丘全市',title:'冬春水利和高标准农田建设加快推进',summary:'商丘新闻联播关注农田建设、特色蔬菜产业和乡村生活。乡亲们可以打开原报道了解详情。',date:'2026-12-21',source:'商丘网络电视台',url:'https://sqtvstation.cn/archives/8209'},
 {icon:'🧺',county:'商丘全市',title:'商丘开展助农活动，推介县域特色农产品',summary:'12月11日，助农活动在商丘开展，搭建农产品展示、销售和电商合作交流渠道。',date:'2026-12-11（活动）',source:'商丘统战',url:'https://sq.rootinhenan.gov.cn/sitesources/sq/page_pc/bzlt/article31b1b1aa16d64fc28ee93c96e2982682.html'},
 {icon:'🏡',county:'虞城县',title:'虞城发展现代农业和乡村便民服务',summary:'河南日报报道虞城县在农田建设、特色产业和乡村便民食堂等方面的探索。',date:'2026-12-02',source:'河南日报',url:'https://henandaily.cn/news/2026/1202/1272457.html'}
];
const weather = {'商丘全市':[7,-2],'梁园区':[7,-2],'睢阳区':[7,-2],'睢县':[8,-3],'民权县':[8,-3],'虞城县':[8,-2],'柘城县':[8,-1],'宁陵县':[8,-2],'夏邑县':[7,-2],'永城市':[8,0]};
const weatherDate='2026-12-29';
const localDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let region=store.get('zc-region',{county:'',town:'',village:''});
let state='home', queryText='', recognition, autoSpeak=true, timer, mediaRecorder, audioChunks=[], audioDraft='', stream, recordingTimeout;
function county(){return region.county||'商丘全市'}
function regionLabel(){return ['河南 · 商丘',region.county,region.town,region.village].filter(Boolean).join(' · ')}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('visible'),4000)}
function speak(message){
 const text=String(message||'').trim();
 if(!text)return;
 if(!('speechSynthesis' in window)){toast('此浏览器暂不支持语音朗读，可以请家人帮忙。');return}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.83;
 const voices=speechSynthesis.getVoices();const voice=voices.find(v=>v.lang.toLowerCase()==='zh-cn')||voices.find(v=>v.lang.toLowerCase().startsWith('zh'));
 if(voice)u.voice=voice;
 u.onstart=()=>{$('stopAudio').hidden=false};
 u.onend=()=>{$('stopAudio').hidden=true};
 u.onerror=e=>{$('stopAudio').hidden=true;if(!['canceled','interrupted'].includes(e.error))toast('语音播放未完成，请检查设备中文语音设置或尝试其他浏览器。')};
 speechSynthesis.speak(u)}catch{toast('无法播放语音。')}
}
function stopSpeech(){if(window.speechSynthesis)speechSynthesis.cancel();$('stopAudio').hidden=true}
const listenBtn = (text,label='听一听')=>'<button class="listen" data-speak="'+esc(text)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">🔊</button>';
const link = (title,url,cl='full outline')=>'<a class="'+cl+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>';
const sources = items => '<div class="sources"><h3>到哪里查？</h3>'+items.map(([n,u])=>link(n,u,'')).join('')+'</div>';
const info = (title,body,more='',spoken=title+'。'+body)=>'<article class="info-card"><div class="row"><h3>'+esc(title)+'</h3>'+listenBtn(spoken)+'</div><p>'+esc(body)+'</p>'+more+'</article>';
function articleHTML(a,full=false){return '<article class="article"><div class="article-emoji" aria-hidden="true">'+a.icon+'</div><div class="article-body"><a href="'+esc(a.url)+'" target="_blank" rel="noopener noreferrer">'+esc(a.title)+'</a><p>'+esc(a.summary)+'</p><div class="meta"><span class="badge">'+esc(a.county)+'</span>'+esc(a.source)+' · '+esc(a.date)+'</div>'+(full?link('查看原文',a.url,'subtle-btn'):'')+'</div>'+listenBtn(a.title+'。'+a.summary+'。来源：'+a.source+'。'+a.date,'听这条新闻')+'</article>'}
function renderHome(){
 $('regionName').textContent=regionLabel();
 $('serviceGrid').innerHTML=services.map(s=>'<button class="service-card" data-route="'+s.id+'"><span class="service-icon" aria-hidden="true">'+s.icon+'</span><span><strong>'+s.title+'</strong><small>'+s.desc+'</small></span></button>').join('');
 let visible=articles.filter(a=>!region.county||a.county===county()||a.county==='商丘全市');
 $('newsList').innerHTML=visible.map(a=>articleHTML(a)).join('')||'<p class="muted">暂时没有本地区已收集的新闻。</p>';
 const w=weather[county()]||weather['商丘全市'];
 $('weatherHome').innerHTML='<div class="weather-temp">'+w[1]+'～'+w[0]+'℃</div><p>'+esc(county())+' · '+(localDate===weatherDate?'当日已收集预报':'历史预报快照')+'</p><p class="muted">12月29日 11:30发布 · 中国天气网</p>'+(localDate!==weatherDate?'<p class="muted">已非今天预报，请点击下方查询最新天气。</p>':'');
}
function renderDetail(id){
 const s=services.find(x=>x.id===id)||{id:'talk',icon:'💬',title:'有事您说话',desc:'留言、求助、分享故事'};
 const header='<div class="detail-head"><button class="back" data-home>‹ 首页</button><div class="detail-title"><h2>'+esc(s.title)+'</h2></div>'+listenBtn(s.title+'。'+s.desc,'听栏目介绍')+'</div>';
 const hero='<div class="detail-hero"><span aria-hidden="true">'+s.icon+'</span><div><h2>'+esc(s.desc)+'</h2><p>'+esc(regionLabel())+'</p></div></div>';
 const question=queryText?'<div class="result-question">您问的是：'+esc(queryText)+'</div>':'';
 let body='';
 if(id==='news'){
   const selected=articles.filter(a=>!region.county||a.county===county()||a.county==='商丘全市');
   body='<div class="disclaimer">这里是已收集的真实公开消息，并非实时新闻流。村级通知请向村委会确认。</div><div class="details-list">'+selected.map(a=>articleHTML(a,true)).join('')+'</div>'+sources([['商丘市人民政府 · 查看本地公告',official.city]]);
 }
 if(id==='market'||id==='grain'){
   const items=id==='market'?[['🥬 白菜','元/斤'],['🥚 鸡蛋','元/斤'],['🥩 猪肉','元/斤'],['🍅 西红柿','元/斤'],['🫙 食用油','按规格'],['🌾 面粉','元/斤']]:[['🌾 小麦','元/斤'],['🌽 玉米','元/斤'],['🥜 花生','元/斤'],['🫘 大豆','元/斤'],['🌶️ 辣椒','元/斤']];
   const msg=id==='market'?'目前未取得商丘各乡镇零售市场的实时可信价格。请向附近集市或商店询价，勿将批发价当作零售价。':'目前未取得您所在乡镇当日粮食收购点的可信价格。粮食品种、水分、等级和收购点都会影响报价，卖粮前请核实。';
   body='<div class="disclaimer">'+esc(msg)+'</div><div class="detail-grid">'+items.map(([n,u])=>'<article class="info-card"><div class="row"><h3>'+n+'</h3>'+listenBtn(n.split(' ').slice(1).join(' ')+'价格暂未核实。请向本地市场或收购点核实。')+'</div><div class="value">待核实</div><p class="muted">'+u+' · 暂无可信本地报价</p></article>').join('')+'</div>'+sources([['农业农村部 · 市场与信息化司（参考市场信息）',official.price],['商丘市人民政府 · 查询本地价格信息',official.city]]);
 }
 if(id==='office'){
   body='<div class="disclaimer">不同乡镇、银行网点和节假日的营业时间可能不同。以下为已核实的一个政务事项查询示例，不代表所有网点。</div><div class="detail-grid">'+
   info('🏛️ 商丘市政务服务中心（公开办事指南示例）','工作日：上午9:00–12:00，下午13:00–17:00；法定节假日除外。地点：梁园区火车站核心区绿轴中央广场。来源：河南政务服务门户，请核对所办事项。',link('查看原办事指南',official.office))+
   info('🏦 银行营业时间','本站尚未收集并确认各乡镇银行网点时间。请先确认银行名称及网点，拨打官方客服电话核实当日营业情况。','<label for="bankName" class="muted">输入银行或具体网点</label><input id="bankName" type="text" placeholder="例如：某镇农业银行"><button class="full primary" id="bankCheck">查询提示</button><p class="muted" id="bankResult"></p>')+
   info('🏢 乡镇政府 / 便民服务中心','请在河南政务服务网选择商丘市及县区、具体办事事项，查看办事地址、办公时间及咨询电话。',link('打开河南政务服务网',official.gov))+
   info('📞 去办事前先问清楚','核对上班时间、是否需要预约、身份证及其他所需材料。请不要把银行卡密码、验证码填写在网站。')+'</div>'+sources([['河南政务服务网',official.gov],['商丘市人民政府',official.city]]);
 }
 if(id==='farm'){
   body='<div class="detail-grid">'+
   info('🌾 冬小麦田里看看啥','查看田间苗情、墒情、杂草和冻害情况。发现成片发黄、病虫异常时，拍照并咨询当地农业技术人员。')+
   info('🦠 庄稼生病咋办','先拍下全株、受害叶片和田间分布，记录作物、症状出现时间。不要仅凭图片自行用药，向当地农技人员咨询。')+
   info('💧 种地先看天','关注当地天气与土壤墒情，结合农技人员的当地农时建议安排田间作业。', '<button class="full outline" data-route="weather">去看天气</button>')+
   info('📚 想学更多农技','农业农村部发布农业生产和技术信息。请结合商丘当地实际情况和农技人员建议。',link('查看农业农村部',official.farm))+'</div>'+sources([['商丘市人民政府 · 农业相关通知',official.city],['农业农村部',official.farm]]);
 }
 if(id==='supplies'){
   body='<div class="disclaimer">此处提供农资选购信息，不是网上商城。暂未核实具体当地品牌、价格或商户，不推荐未验证产品。</div><div class="detail-grid">'+
   info('🌱 种子','查看作物品种、适宜区域、检验合格信息及包装标签，保留购物凭证，向正规经销点咨询。')+
   info('🧪 化肥','核对生产商、产品标识、规格和养分含量。具体施用方案须结合土壤和作物需求，咨询农技人员。')+
   info('🛡️ 农药','确认产品登记、适用作物及标签说明，按批准标签和安全要求使用，不购来源不明或过期产品。')+
   info('🚜 农机与维修','找当地正规农机经销、维修服务点。先问清型号、服务费用和售后保障，查看票据。')+'</div>'+sources([['农业农村部 · 农资与农业信息',official.farm],['商丘市人民政府 · 本地公开信息',official.city]]);
 }
 if(id==='weather'){
   body='<div class="disclaimer">以下是中国天气网2026年12月29日11:30发布的预报快照，不自动刷新。'+(localDate!==weatherDate?'此数据已非今天预报，':'')+'出门及农事安排前请查看最新预报和预警。</div><div class="detail-grid">'+Object.entries(weather).sort(([a],[b])=>a===county()?-1:b===county()?1:0).map(([n,[hi,lo]])=>'<article class="info-card"><div class="row"><h3>🌤️ '+n+'</h3>'+listenBtn(n+'十二月二十九日十一点半发布的预报，最低'+lo+'度，最高'+hi+'度。请查看最新预报。')+'</div><div class="value">'+lo+'～'+hi+'℃</div><p class="muted">预报快照 · 2026-12-29</p></article>').join('')+'</div>'+sources([['中国天气网 · 商丘各县最新天气',official.weather]]);
 }
 if(id==='policy'){
   body='<div class="disclaimer">补贴资格、金额、办理时间因地区和年度不同，本站不提供未核实的金额与截止日期。</div><div class="detail-grid">'+
   info('🌾 种地补贴','向村委会或乡镇农业服务机构咨询当年耕地地力保护补贴、申报条件和发放情况。')+
   info('🚜 农机购置补贴','以当年政策公布的补贴机具范围和办理办法为准，购买前先询问当地相关部门。')+
   info('🩺 医保和养老','通过河南政务服务网查询居民医保、养老相关办理事项；是否符合条件，以当地经办机构为准。',link('查办理事项',official.gov))+
   info('🗣️ 政策听不懂怎么办','点击每张卡片上的喇叭听简短说明。正式政策请以主管部门原文为准。')+'</div>'+sources([['商丘市人民政府 · 惠农政策与公告',official.city],['河南政务服务网',official.gov]]);
 }
 if(id==='talk'){
   body='<div class="form-panel"><h3>您想说点啥？</h3><p class="muted">当前为本机留言练习，留言不会上传或发送给村委会。请勿填写身份证号、手机号、银行卡等隐私信息。</p><form id="postForm"><label for="postType">留言类型</label><select id="postType"><option>生活求助</option><option>意见建议</option><option>乡村故事</option><option>信息报错</option></select><label for="postText">文字留言（选填，可直接录音）</label><textarea id="postText" maxlength="1000" placeholder="有事您就说……"></textarea><div class="record-actions"><button type="button" class="primary" id="recordStart">🎙 开始录音</button><button type="button" class="recording" id="recordStop" disabled>⏹ 停止录音</button></div><p id="recordStatus" class="muted">录音最长30秒，需允许使用麦克风。</p><audio id="audioPreview" controls hidden></audio><button class="full primary" type="submit">保存到本机</button></form></div><div class="form-panel"><h3>我保存的留言</h3><div id="postList"></div></div>';
 }
 $('detailView').innerHTML=header+hero+question+body;
 if(id==='talk')initTalk();
 if(id==='office'){$('bankCheck').onclick=()=>{const name=$('bankName').value.trim();$('bankResult').textContent=name?'尚无“'+name+'”已核实的本地网点营业时间，请使用该银行官方渠道查询。':'请先输入银行或网点名称。';speak($('bankResult').textContent)}}
}
function navigate(id,opts={}){if(state==='talk'&&id!=='talk')stopRecording(true);stopSpeech();state=id;queryText=opts.question||'';$('homeView').hidden=id!=='home';$('detailView').hidden=id==='home';
 if(id==='home')renderHome();else if(id!=='search')renderDetail(id);
 document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.toggle('active',id==='home'?b.hasAttribute('data-home'):b.dataset.route===id));
 window.scrollTo({top:0,behavior:'instant'});
 if(opts.speak){let d=services.find(x=>x.id===id);speak(d?d.title+'。'+d.desc+'。'+(id==='grain'||id==='market'?'本地实时价格暂未核实，请查看查询来源。':'已经打开栏目，点击喇叭可以听到内容。'):'已经打开留言页面。')}
}
function search(q,voice=false){
 q=q.trim();if(!q){toast('请说出或输入您要查的问题。');return}
 $('query').value=q;const patterns=services.map(s=>({s,score:s.keys.split(' ').reduce((a,k)=>a+(q.includes(k)?k.length:0),0)+(q.includes(s.title)?10:0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 if(/留言|求助|建议|有话说|投诉/.test(q))patterns.unshift({s:{id:'talk',title:'有事您说话',icon:'💬',desc:'留言、求助、建议'},score:99});
 if(patterns.length===1||patterns[0]?.score>=(patterns[1]?.score||0)+3){navigate(patterns[0].s.id,{question:q,speak:voice});return}
 navigate('search');queryText=q;
 const list=patterns.length?patterns.map(o=>o.s):services;
 $('detailView').innerHTML='<div class="detail-head"><button class="back" data-home>‹ 首页</button><h2>查询结果</h2></div><div class="result-question">您问的是：'+esc(q)+'</div><div class="disclaimer">'+(patterns.length?'找到以下相关栏目，请选择。':'还没有找到准确匹配的信息，请选择您需要的栏目。')+'</div>'+list.map(s=>'<button class="search-result" data-route="'+s.id+'"><span>'+s.icon+'</span><span><strong>'+s.title+'</strong><small>'+s.desc+'</small></span></button>').join('');
 if(voice)speak(patterns.length?'找到以下相关服务。'+list.map(x=>x.title).join('，')+'。请点击选择。':'暂时没有找到相关信息。您可以选择一个服务栏目，或者换一种说法。');
}
function openVoice(){if(!$('voiceDialog').open)$('voiceDialog').showModal();$('voiceStatus').textContent='点麦克风，说出您的问题';$('voiceInput').value='';}
function stopRecognition(){if(recognition){try{recognition.abort()}catch{}recognition=null}$('startSpeech').classList.remove('listening')}
function startRecognition(){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!API){$('voiceStatus').textContent='此浏览器不支持语音识别';$('voiceHelp').textContent='您可以点击下方的问题，或请家人帮忙输入。推荐使用支持中文语音的浏览器。';toast('语音识别暂不可用');return}
 stopSpeech();stopRecognition();recognition=new API();recognition.lang='zh-CN';recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{$('startSpeech').classList.add('listening');$('voiceStatus').textContent='正在听，您慢慢说……'};
 recognition.onresult=e=>{const q=e.results[0][0].transcript;$('voiceInput').value=q;$('voiceStatus').textContent='听到：'+q;setTimeout(()=>{if(!$('voiceDialog').open)return;$('voiceDialog').close();search(q,true)},500)};
 recognition.onerror=()=>{$('voiceStatus').textContent='没有听清或麦克风不可用';$('voiceHelp').textContent='请再试一次，或点击下面的常见问题。'};
 recognition.onend=()=>{$('startSpeech').classList.remove('listening')};
 try{recognition.start()}catch{$('voiceStatus').textContent='语音识别暂不可用'}
}
function stopRecording(discard=false){if(mediaRecorder&&mediaRecorder.state==='recording'){if(discard)mediaRecorder.onstop=null;try{mediaRecorder.stop()}catch{}}clearTimeout(recordingTimeout);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}if(discard){audioDraft='';audioChunks=[]}}
function initTalk(){
 audioDraft=''; audioChunks=[];
 $('recordStart').onclick=async()=>{
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('recordStatus').textContent='此设备暂不支持录音，请使用文字留言。';return}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(state!=='talk'){stream.getTracks().forEach(t=>t.stop());return}
   audioChunks=[];mediaRecorder=new MediaRecorder(stream);mediaRecorder.ondataavailable=e=>{if(e.data.size)audioChunks.push(e.data)};
   mediaRecorder.onstop=()=>{const blob=new Blob(audioChunks,{type:mediaRecorder.mimeType||'audio/webm'});const reader=new FileReader();reader.onload=()=>{if(state!=='talk')return;audioDraft=reader.result;$('audioPreview').src=audioDraft;$('audioPreview').hidden=false;$('recordStatus').textContent='录音已完成，可先试听再保存。'};reader.readAsDataURL(blob);if(state==='talk'){$('recordStart').disabled=false;$('recordStop').disabled=true}};
   mediaRecorder.start();$('recordStart').disabled=true;$('recordStop').disabled=false;$('recordStatus').textContent='正在录音，请说话（最长30秒）……';recordingTimeout=setTimeout(()=>stopRecording(),30000);
  }catch{$('recordStatus').textContent='录音失败，请检查麦克风授权，或使用文字留言。';stopRecording(true)}
 };
 $('recordStop').onclick=()=>stopRecording();
 $('postForm').onsubmit=e=>{e.preventDefault();if(mediaRecorder?.state==='recording'){toast('请先停止录音');return}
  const text=$('postText').value.trim();if(!text&&!audioDraft){toast('请先录音或输入留言');return}
  const posts=store.get('zc-posts',[]);posts.unshift({id:Date.now(),type:$('postType').value,text,audio:audioDraft,region:regionLabel(),date:new Date().toLocaleString('zh-CN')});
  if(!store.set('zc-posts',posts)){toast('本机空间不足，保存失败。请删除旧留言后再试。');return}
  $('postForm').reset();$('audioPreview').hidden=true;$('audioPreview').removeAttribute('src');audioDraft='';$('recordStatus').textContent='留言已保存在本机，没有对外发布。';renderPosts();speak('留言已保存在本机，没有对外发送。');
 };
 renderPosts();
}
function renderPosts(){const posts=store.get('zc-posts',[]);$('postList').innerHTML=posts.length?posts.map(p=>'<div class="local-post"><strong>'+esc(p.type)+'</strong><p>'+esc(p.text||'语音留言')+'</p>'+(p.audio&&p.audio.startsWith('data:audio/')?'<audio controls preload="none" src="'+esc(p.audio)+'"></audio>':'')+'<div class="post-footer"><span class="muted">'+esc(p.date)+' · '+esc(p.region)+'</span><button class="danger" data-delete="'+p.id+'">删除</button></div></div>').join(''):'<p class="muted">还没有留言，您可以先试试录一段。</p>'}
document.addEventListener('click',e=>{
 const button=e.target.closest('button,[data-home]');if(!button)return;
 if(button.hasAttribute('data-home')){e.preventDefault();navigate('home');return}
 if(button.dataset.route){navigate(button.dataset.route,{speak:autoSpeak,question:state==='search'?queryText:''});return}
 if(button.dataset.speak){speak(button.dataset.speak);return}
 if(button.dataset.close){$(button.dataset.close).close();return}
 if(button.dataset.question){$('voiceDialog').close();search(button.dataset.question,true);return}
 if(button.dataset.delete){if(confirm('确定删除这条本机留言吗？')){const list=store.get('zc-posts',[]).filter(p=>String(p.id)!==button.dataset.delete);if(store.set('zc-posts',list))renderPosts();else toast('删除失败，请重试。')}return}
});
$('locationBtn').onclick=()=>{$('county').value=region.county||'';$('town').value=region.town||'';$('village').value=region.village||'';$('regionDialog').showModal()};
$('regionForm').onsubmit=e=>{e.preventDefault();region={county:$('county').value,town:$('town').value.trim(),village:$('village').value.trim()};store.set('zc-region',region);$('regionDialog').close();$('regionName').textContent=regionLabel();navigate(state==='search'?'home':state);toast('已选择家乡：'+regionLabel())};
$('fontToggle').onclick=()=>{const on=!document.documentElement.classList.contains('large-text');document.documentElement.classList.toggle('large-text',on);$('fontToggle').setAttribute('aria-pressed',String(on));$('fontToggle').innerHTML='<span class="font-icon">大</span><span>'+(on?'普通版':'大字版')+'</span>';store.set('zc-large',on);autoSpeak=true;if(on)speak('已打开大字版，选择服务后会朗读栏目提示。')};
if(store.get('zc-large',false)){document.documentElement.classList.add('large-text');$('fontToggle').setAttribute('aria-pressed','true');$('fontToggle').innerHTML='<span class="font-icon">大</span><span>普通版</span>';autoSpeak=true}
$('readPage').onclick=()=>speak('欢迎来到咱村有话说。当前地区是'+regionLabel()+'。点击大麦克风可以说出问题。'+(state==='home'?'这里可以听新闻、查物价、查粮价、去办事、学种地、找农资、看天气、查惠农政策。点击有事您说话，可以在本机录音留言。':$('detailView').innerText.slice(0,900)));
$('heroListen').onclick=()=>speak('乡亲您好！欢迎来到咱村有话说。不用打字，点黄色麦克风就能提问。也可以点击大图标直接查新闻、物价、粮价、办事时间、农技和天气。');
$('voiceAsk').onclick=()=>{openVoice();startRecognition()};$('bottomVoice').onclick=()=>{openVoice();startRecognition()};$('startSpeech').onclick=startRecognition;
$('voiceDialog').addEventListener('close',stopRecognition);
$('searchForm').onsubmit=e=>{e.preventDefault();search($('query').value)};
$('voiceForm').onsubmit=e=>{e.preventDefault();const q=$('voiceInput').value.trim();if(!q){toast('请先输入问题');return}$('voiceDialog').close();search(q,true)};
$('stopAudio').onclick=stopSpeech;
renderHome();
