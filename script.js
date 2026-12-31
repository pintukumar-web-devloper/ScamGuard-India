const samples={
  upi:"Your UPI refund is pending. To receive it, approve this collect request and enter your UPI PIN now. Offer expires in 10 minutes.",
  job:"Work from home! Earn Rs 5,000 daily by liking videos. Pay Rs 299 registration fee to activate your account.",
  parcel:"Your parcel is on hold. Update your address using this unexpected link: http://parcel-update.example.xyz/track",
  kyc:"URGENT: Your bank account will be blocked today. Complete KYC using this link and share the OTP to avoid suspension.",
  normal:"Hello, how are you? I will meet you at the library tomorrow."
};
const input=document.getElementById('messageInput');
const count=document.getElementById('charCount');
const result=document.getElementById('result');
const checkBtn=document.getElementById('checkBtn');

document.querySelector('.menu-toggle')?.addEventListener('click',()=>{
  const nav=document.querySelector('.nav');
  const open=nav.classList.toggle('open');
  document.querySelector('.menu-toggle').setAttribute('aria-expanded',String(open));
});
input?.addEventListener('input',()=>{
  if(input.value.length>5000) input.value=input.value.slice(0,5000);
  if(count) count.textContent=input.value.length.toLocaleString()+' / 5,000';
});
document.querySelectorAll('[data-sample]').forEach(button=>button.addEventListener('click',()=>{
  if(input){input.value=samples[button.dataset.sample]||'';input.dispatchEvent(new Event('input'));input.focus();}
}));

function analyseMessage(raw){
  const text=raw.trim();
  const lower=text.toLowerCase();
  const signals=[];
  const add=(kind,reason)=>signals.push({kind,reason});
  const has=(pattern)=>pattern.test(lower);

  const urls=text.match(/https?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+/gi)||[];
  const asksSecret=has(/\b(send|share|tell|provide|enter|submit|confirm|reveal)\b.{0,35}\b(otp|one[- ]time password|upi pin|atm pin|cvv|password|पासवर्ड|ओटीपी|पिन)\b|\b(otp|one[- ]time password|upi pin|atm pin|cvv|password|पासवर्ड|ओटीपी|पिन)\b.{0,30}\b(bhejo|बताओ|भेजो|share|send|enter|submit|provide)\b/);
  const receivePin=has(/\b(receive|get|claim)\b.{0,35}\b(refund|money|payment)\b.{0,50}\b(upi pin|pin|otp|scan|collect request)\b|\b(refund|पैसे|रिफंड)\b.{0,45}\b(upi pin|pin|otp|collect request)\b/);
  const upfront=has(/\b(registration|joining|training|processing|withdrawal|unlock|activation) fee\b|\b(pay|deposit|transfer)\b.{0,25}(₹|rs\.?\s?\d|inr\s?\d|money|fee|deposit)|\b(पहले|रजिस्ट्रेशन|प्रोसेसिंग) फीस\b/);
  const jobOffer=has(/work from home|part[- ]time job|task job|earn.{0,20}(daily|per day|₹|rs\.?\s?\d)|job offer|नौकरी|घर बैठे कमाई/);
  const threat=has(/account.{0,30}(blocked|suspend|freeze)|account.{0,20}(block|बंद).{0,20}(today|आज)|arrest|digital arrest|police case|legal action|warrant|कानूनी कार्रवाई|गिरफ्तार/);
  const urgency=has(/urgent|immediately|within \d+ hours|expires in|last chance|act now|turant|तुरंत|अभी करें|आज ही/);
  const linkPressure=urls.length>0 && has(/click|open|tap|update|verify|login|क्लिक|लिंक खोल|अपडेट करें|वेरिफाई/);
  const remote=has(/anydesk|teamviewer|remote access|screen.?share|install.{0,25}(apk|app)|download.{0,25}apk|रिमोट एक्सेस|स्क्रीन शेयर/);
  const authorityMoney=threat && has(/pay|transfer|deposit|send money|fine|fee|जुर्माना|पैसे भेज|भुगतान/);
  const unrealistic=has(/guaranteed (income|return|profit)|double your money|risk[- ]free profit|win(ner)? a lottery|you have won|free prize|बिना जोखिम.{0,20}(मुनाफा|कमाई)|गारंटीड कमाई/);
  const oddUrl=[];
  for(const rawUrl of urls){
    try{
      const u=new URL(rawUrl.startsWith('www.')?'https://'+rawUrl:rawUrl);
      const host=u.hostname.toLowerCase();
      if(u.protocol!=='https:') oddUrl.push('The link does not use HTTPS. This is a caution sign, not proof of fraud.');
      if(host.startsWith('xn--')||host.includes('.xn--')) oddUrl.push('The web address contains an internationalised/punycode domain. Check the spelling carefully.');
      if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) oddUrl.push('The link uses a raw IP address instead of a familiar domain.');
      if(/(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy)$/.test(host)) oddUrl.push('The link is shortened, so its destination is not clear from the text.');
    }catch(e){oddUrl.push('A web address could not be parsed. Do not open it until independently verified.');}
  }
  if(asksSecret) add('strong','The message appears to ask for a secret such as an OTP, PIN, CVV or password. Do not share these details.');
  if(receivePin) add('strong','It links receiving money or a refund with a PIN, OTP, QR scan or collect request. That is a serious payment warning sign.');
  if(remote) add('strong','It mentions remote access, screen sharing or installing an app. Do not follow such instructions from an unknown contact.');
  if(authorityMoney) add('strong','It combines an authority or arrest threat with a demand for money.');
  if(jobOffer && upfront) add('strong','It combines a job/task offer with an upfront fee or deposit.');
  if(unrealistic) add('medium','It promises a prize, guaranteed profit or unusually easy earnings.');
  if(threat && !authorityMoney) add('medium','It uses an account-block, legal or authority threat. Verify independently; the wording alone does not prove fraud.');
  if(urgency && (linkPressure||upfront||asksSecret||threat)) add('medium','It creates urgency while asking you to click, pay, share information or respond to a threat.');
  if(linkPressure) add('medium','It asks you to use a link to update, verify or log in. Open the organisation’s official app/site yourself instead.');
  oddUrl.forEach(reason=>add('caution',reason));
  const unique=[...new Map(signals.map(s=>[s.reason,s])).values()];
  const strong=unique.filter(s=>s.kind==='strong').length;
  const medium=unique.filter(s=>s.kind==='medium').length;
  let status,heading,summary;
  if(strong>=1 || medium>=2){
    status='suspicious';heading='Suspicious warning signs found';
    summary='The text contains patterns commonly used in scams. This is a warning, not proof that the sender or message is fraudulent.';
  }else if(medium===1 || unique.length>0){
    status='caution';heading='Needs careful verification';
    summary='A caution sign was found, but there is not enough evidence to call this a scam. Verify the sender and request independently.';
  }else{
    status='ordinary';heading='No clear scam pattern detected';
    summary='This appears to be ordinary text, or the checker found no strong warning signs. It does not prove the message, sender or link is genuine or safe.';
  }
  if(urls.length===0 && unique.length===0){
    summary='This looks like ordinary written text based on the words provided. The checker found no clear scam request. It cannot verify who wrote it or the context.';
  }
  return {status,heading,summary,signals:unique,hasUrl:urls.length>0};
}

function showResult(){
  const value=input?.value.trim()||'';
  if(!value){
    result.classList.remove('hidden');
    result.innerHTML='<p>Please paste text or a website link first.</p>';
    return;
  }
  if(value.length>5000)return;
  const data=analyseMessage(value);
  const label=data.status==='suspicious'?'Suspicious pattern':data.status==='caution'?'Check carefully':'No clear scam pattern';
  const inputType=data.hasUrl?'Text or message containing a website link':'Plain text / message';
  const color=data.status==='suspicious'?'#b93838':data.status==='caution'?'#a56a12':'#176b4a';
  const signals=data.signals.length
    ?'<ul>'+data.signals.map(item=>'<li>'+item.reason+'</li>').join('')+'</ul>'
    :'<p>No specific scam indicator was found in the supplied text.</p>';
  result.classList.remove('hidden');
  result.innerHTML='<p><b>Input detected:</b> '+inputType+'</p><div class="result-head"><h3>'+data.heading+'</h3><span class="risk-pill" style="color:'+color+';background:'+color+'16">'+label+'</span></div><p>'+data.summary+'</p><h4>What the checker noticed</h4>'+signals+'<h4>What you should do</h4><ul><li>Do not share OTPs, UPI PINs, passwords or card security codes.</li><li>Do not pay a fee or approve a payment just because a message asks you to.</li><li>Verify unexpected requests using the organisation’s official app, website or a contact number found independently.</li><li>If money has been lost, contact your bank/payment provider and report promptly at <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener">cybercrime.gov.in</a> or call 1930.</li></ul><p class="disclaimer"><b>Honest limitation:</b> This is an offline, rule-based text check. It does not contact banks, inspect a live threat database, verify the sender or open/test links. Scammers can write ordinary-looking messages, and legitimate messages can contain warning words. Never treat this result as a final fraud verdict.</p><p class="disclaimer">Safety guidance: <a href="https://cert-in.org.in/" target="_blank" rel="noopener">CERT-In</a> · <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener">National Cyber Crime Reporting Portal</a></p>';
  result.scrollIntoView({behavior:'smooth',block:'nearest'});
}
checkBtn?.addEventListener('click',showResult);


/* Search and filter the Scam Library */
const guideSearch=document.getElementById('guideSearch');
if(guideSearch){
  const cards=[...document.querySelectorAll('[data-guide-card]')];
  const count=document.getElementById('guideCount');
  const filterGuides=()=>{
    const q=guideSearch.value.trim().toLowerCase();
    let visible=0;
    cards.forEach(card=>{
      const match=card.textContent.toLowerCase().includes(q);
      card.hidden=!match;
      if(match)visible++;
    });
    if(count)count.textContent='Showing '+visible+' of '+cards.length+' guides';
  };
  guideSearch.addEventListener('input',filterGuides);
  filterGuides();
}


/* Add one quiet ad area at the bottom of every page, immediately before the footer. */
document.querySelectorAll('footer.footer').forEach(footer=>{
  if(footer.previousElementSibling?.classList.contains('bottom-ad-space')) return;
  const area=document.createElement('section');
  area.className='bottom-ad-space';
  area.setAttribute('aria-label','Advertisement space');
  area.innerHTML='<div class="bottom-ad-inner"><span>ADVERTISEMENT</span><div class="bottom-ad-placeholder">Advertisement space</div></div>';
  footer.before(area);
});


/* GLOBAL STICKY BRAND BANNER — shown above the site header on every page. */
const siteHeader=document.querySelector('.topbar');
if(siteHeader && !document.getElementById('scamGuardStickyBanner')){
 const banner=document.createElement('div');
 banner.id='scamGuardStickyBanner';
 banner.className='sg-sticky-banner';
 banner.innerHTML='<a class="sg-banner-brand" href="/ScamGuard-India/" aria-label="ScamGuard India home">SCAMGUARD <b>INDIA</b></a><span class="sg-banner-tagline">Pause. Check. Stay Protected.</span><a class="sg-banner-download" href="https://github.com/pintukumar-web-devloper/ScamGuard-India/releases/download/scamguard-v1.0.0-beta.1/app-debug.apk" download="ScamGuard-India-beta.apk">Download APK ↓</a>';
 siteHeader.parentNode.insertBefore(banner,siteHeader);
}

/* DIRECT ANDROID APK DOWNLOAD — the anchor points to the confirmed GitHub Release asset. */
const topInner=document.querySelector('.top-inner');
if(topInner){
 const oldCta=topInner.querySelector('.nav-cta');
 if(oldCta){
  const downloadLink=document.createElement('a');
  downloadLink.id='downloadApkBtn';
  downloadLink.className='nav-cta install-app-btn';
  downloadLink.href='https://github.com/pintukumar-web-devloper/ScamGuard-India/releases/download/scamguard-v1.0.0-beta.1/app-debug.apk';
  downloadLink.setAttribute('download','ScamGuard-India-beta.apk');
  downloadLink.setAttribute('aria-label','Download ScamGuard India Android APK');
  downloadLink.textContent='Download APK ↓';
  oldCta.replaceWith(downloadLink);
 }
}
if('serviceWorker' in navigator){
 window.addEventListener('load',()=>{
  navigator.serviceWorker.register('/ScamGuard-India/sw.js').catch(()=>{});
 });
}


/* Hide APK download promotions inside the Android app only. Keep them visible on the public website. */
if(navigator.userAgent.includes('ScamGuardAndroidApp')){
  document.querySelectorAll('.sg-banner-download, #downloadApkBtn, .apk-hero-download, a[href*="app-debug.apk"]').forEach(el=>el.remove());
}
