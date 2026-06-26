/* ==========================================================================
   Apology Generator - JavaScript Core (app.js)
   Features:
   - Dynamic templates based on tone, severity & kowtow multiplier
   - Interactive Kowtow Simulator with Web Audio feedback & CSS anim
   - Speech Synthesis (TTS) with custom voice/speed settings
   - Canvas Rendering for card download
   - Dynamic Severity theme swapping
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const body = document.body;
  const receiverInput = document.getElementById('receiver-input');
  const senderInput = document.getElementById('sender-input');
  const reasonSelect = document.getElementById('reason-select');
  const customReason = document.getElementById('custom-reason');
  const compensationInput = document.getElementById('compensation-input');
  const toneCards = document.querySelectorAll('.tone-card');
  const severitySlider = document.getElementById('severity-slider');
  const severityBadge = document.getElementById('severity-badge');
  const kowtowBtn = document.getElementById('kowtow-btn');
  const kowtowSvg = document.querySelector('.kowtow-svg');
  const kowtowCountEl = document.getElementById('kowtow-count');
  const sincerityMultiplierEl = document.getElementById('sincerity-multiplier');
  
  const generateBtn = document.getElementById('generate-btn');
  const genStatus = document.getElementById('gen-status');
  
  const cardReceiverTxt = document.getElementById('card-receiver-txt');
  const cardBodyTxt = document.getElementById('card-body-txt');
  const cardSincerityTxt = document.getElementById('card-sincerity-txt');
  const cardDateTxt = document.getElementById('card-date-txt');
  
  const copyBtn = document.getElementById('copy-btn');
  const speakBtn = document.getElementById('speak-btn');
  const speakText = document.getElementById('speak-text');
  const downloadBtn = document.getElementById('download-btn');
  
  const ttsToggle = document.getElementById('tts-settings-toggle');
  const ttsSettingsPanel = document.querySelector('.tts-settings-panel');
  const ttsRate = document.getElementById('tts-rate');
  const ttsRateVal = document.getElementById('tts-rate-val');
  const ttsPitch = document.getElementById('tts-pitch');
  const ttsPitchVal = document.getElementById('tts-pitch-val');
  const ttsVoiceSelect = document.getElementById('tts-voice-select');
  
  // App State
  let kowtowCount = 0;
  let multiplier = 1.0;
  let currentGeneratedText = '';
  let typingTimeout = null;
  let isSpeaking = false;
  let synth = window.speechSynthesis;
  let currentUtterance = null;

  // Preset Reasons Mapping
  const reasonPresets = {
    custom: '',
    anniversary: '忘記了我們重要的紀念日，讓你感到不被重視與難過',
    late: '在重要的約會中大遲到，讓你在冷風中孤單地等了我半個多小時',
    'no-reply': '整天已讀不回你的訊息，忽略了你的心情，讓你感到被冷落與不安',
    game: '只顧著跟朋友組隊打遊戲，把你晾在一旁，完全忽略了你的存在和說話',
    'work-late': '工作報告未能按時提交，導致團隊後續流程延誤，給大家添了極大的麻煩',
    'work-bug': '程式碼中寫了個嚴重的 Bug，導致線上系統崩潰，造成公司服務中斷與同仁加班',
    'broken-item': '不小心摔壞了你最心愛的那件物品，對你造成了無法挽回的痛心',
    secret: '一時大嘴巴，把你不希望公開的私密事情說了出去，深深傷害了你對我的信任'
  };

  // Tone definitions
  let selectedTone = 'sincere';

  // 1. Severity Level Handling
  const severityLevels = {
    1: { label: '微不足道 🟢', class: 'severity-badge-level-1', bodyClass: 'severity-1' },
    2: { label: '有些嚴重 🟡', class: 'severity-badge-level-2', bodyClass: 'severity-2' },
    3: { label: '代誌大條 🟠', class: 'severity-badge-level-3', bodyClass: 'severity-3' },
    4: { label: '宇宙災難 🔴', class: 'severity-badge-level-4', bodyClass: 'severity-4' }
  };

  severitySlider.addEventListener('input', (e) => {
    const val = e.target.value;
    // Update badge styling
    severityBadge.className = '';
    severityBadge.classList.add(severityLevels[val].class);
    severityBadge.textContent = severityLevels[val].label;
    
    // Update body theme classes
    body.classList.remove('severity-1', 'severity-2', 'severity-3', 'severity-4');
    body.classList.add(severityLevels[val].bodyClass);
  });

  // Initialize body theme class
  body.classList.add('severity-1');

  // 2. Preset Reason Autofill
  reasonSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val !== 'custom') {
      customReason.value = reasonPresets[val];
    } else {
      customReason.value = '';
      customReason.focus();
    }
  });

  // 3. Tone Selector Toggle
  toneCards.forEach(card => {
    card.addEventListener('click', (e) => {
      toneCards.forEach(c => c.classList.remove('active'));
      const radio = card.querySelector('input[type="radio"]');
      radio.checked = true;
      card.classList.add('active');
      selectedTone = radio.value;
    });
  });

  // 4. Interactive Kowtow Simulator
  kowtowBtn.addEventListener('click', () => {
    kowtowCount++;
    multiplier = (1.0 + kowtowCount * 0.1).toFixed(1);
    
    kowtowCountEl.textContent = kowtowCount;
    sincerityMultiplierEl.textContent = multiplier;
    
    // SVG Bow Animation Trigger
    kowtowSvg.classList.remove('bowing');
    void kowtowSvg.offsetWidth; // trigger reflow
    kowtowSvg.classList.add('bowing');
    
    // Play Web Audio thud sound
    playThudSound();
    
    // Tiny Confetti Burst if kowtow count hits milestones
    if (kowtowCount % 10 === 0 && typeof confetti === 'function') {
      confetti({
        particleCount: 15,
        spread: 30,
        origin: { y: 0.8 }
      });
    }
  });

  // Synth sound generator (No external assets required!)
  function playThudSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90, audioCtx.currentTime);
      // Sweeping frequency down to simulate physical head collision sound
      osc.frequency.exponentialRampToValueAtTime(25, audioCtx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.18);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    } catch (err) {
      console.log('Web Audio API blocked or not supported.');
    }
  }

  // 5. Apology Text Generation Algorithm
  function generateApologyText() {
    const receiver = receiverInput.value.trim() || '對方';
    const sender = senderInput.value.trim() || '我';
    const reason = customReason.value.trim() || '做錯了一些事情';
    const compensation = compensationInput.value.trim();
    const severity = parseInt(severitySlider.value);
    
    // Build templates
    let text = '';
    
    switch (selectedTone) {
      case 'sincere':
        text = generateSincere(receiver, reason, compensation, severity);
        break;
      case 'humorous':
        text = generateHumorous(receiver, reason, compensation, severity);
        break;
      case 'business':
        text = generateBusiness(receiver, reason, compensation, severity);
        break;
      case 'dramatic':
        text = generateDramatic(receiver, reason, compensation, severity);
        break;
      case 'brief':
        text = generateBrief(receiver, reason, compensation, severity);
        break;
      case 'cute':
        text = generateCute(receiver, reason, compensation, severity);
        break;
      case 'geek':
        text = generateGeek(receiver, reason, compensation, severity);
        break;
      case 'wuxia':
        text = generateWuxia(receiver, reason, compensation, severity);
        break;
      case 'poetic':
        text = generatePoetic(receiver, reason, compensation, severity);
        break;
      case 'rap':
        text = generateRap(receiver, reason, compensation, severity);
        break;
      case 'greentea':
        text = generateGreenTea(receiver, reason, compensation, severity);
        break;
      case 'philosophical':
        text = generatePhilosophical(receiver, reason, compensation, severity);
        break;
    }
    
    return applySenderSignature(text, sender, selectedTone);
  }

  function applySenderSignature(text, sender, tone) {
    switch (tone) {
      case 'sincere':
        return text.replace('深感愧疚的 筆', `深感愧疚的 ${sender} 敬筆`);
      case 'humorous':
        return text.replace('跪求原諒的罪人 叩上', `跪求原諒的罪人 ${sender} 叩上`);
      case 'business':
        return text.replace('負責人 敬上', `${sender} 敬上`);
      case 'dramatic':
        return text.replace('一個失去靈魂的罪人 跪筆', `一個失去靈魂的罪人 ${sender} 跪筆`);
      case 'brief':
        return text.replace('對不起。', `對不起。\n\n${sender}`);
      case 'cute':
        return text.replace('求原諒的小寶貝 敬上', `求原諒的 ${sender} 敬上`);
      case 'geek':
        return text + `\n// Signed by ${sender}`;
      case 'wuxia':
        return text.replace('罪臣 負荊叩首', `${sender} 負荊叩首`);
      case 'poetic':
        return text.replace('紙短情長，伏祈珍重', `紙短情長，伏祈珍重\n\n${sender}`);
      case 'rap':
        return text.replace('Peace & Love，只求原諒', `Peace & Love，只求原諒\n\n${sender}`);
      case 'greentea':
        return text.replace('委屈又自責的 敬上', `委屈又自責的 ${sender} 敬上`);
      case 'philosophical':
        return text.replace('理性主體的反思者 啟', `理性主體的反思者 ${sender} 啟`);
      default:
        return text;
    }
  }

  function getKowtowPhrase() {
    if (kowtowCount === 0) return '';
    if (kowtowCount <= 5) {
      return `為了表示歉意，我已經在電腦前默默反省並磕頭了 ${kowtowCount} 次，代表我誠心認錯。`;
    }
    if (kowtowCount <= 15) {
      return `此時此刻，我已經連續向你叩頭了整整 ${kowtowCount} 次，磕得我額頭隱隱作痛，但這都及不上我內心對你的萬分之一愧疚。`;
    }
    return `我現在已經對著地板土下座、瘋狂叩首了 ${kowtowCount} 次（誠意加倍乘數達 ${multiplier}x）！額頭已經紅腫發青，全身關節都在呼喊著我的懊悔，只求你能消消氣。`;
  }

  function generateSincere(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity === 1) {
      intro = `關於我這次${reason}，我感到非常抱歉。這確實是我不夠細心，沒有把事情做好。`;
      bodyText = `我知道小事累積起來也會讓人不舒服，是我太粗心大意了，對不起。`;
    } else if (severity === 2) {
      intro = `我想為我今天${reason}一事，真心地向你說聲對不起。這幾天我一直在自我反省。`;
      bodyText = `這件事情確實是我不成熟、沒有考慮到你的感受。看著你因為我而心情不好，我的心裡也感到非常內疚與不安。`;
    } else if (severity === 3) {
      intro = `寫這封信是我最深切的反省。對於我這次${reason}，我感到無比自責。我知道我的愚蠢行為對你造成了極大的傷害與困擾。`;
      bodyText = `我真的沒有藉口。錯了就是錯了，我明白信任一旦有了裂痕，就需要花很多心力修補。我非常看重我們之間的關係，因此更氣自己為何會犯下如此大錯。`;
    } else {
      intro = `在此，我以最沈痛、最誠懇的心情，向你表達我最深沉的歉意。因為我${reason}，犯下了無法挽回的重大過失。`;
      bodyText = `我知道我的錯誤甚至不是一句簡單的對不起所能原諒的。這段時間我夜不能寐，每一分每一秒都在懊悔自己的所作所為。我願意承擔一切後果，只希望你能明白我痛改前非的真心。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) bodyText += '\n\n' + kowtow;
    
    if (compensation) {
      promise = `我知道口頭道歉遠遠不夠，為了向你賠罪，${compensation}。這是我誠意的一部分，請你一定要給我改過的機會。`;
    } else {
      promise = '我保證從今以後會加倍注意，絕不再犯同樣的錯誤，請你看在我的誠意上原諒我這次。';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n希望你能原諒我。\n\n深感愧疚的 筆`;
  }

  function generateHumorous(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity === 1) {
      intro = `報告大人！關於小的今日${reason}，我已經啟動了緊急自我檢討系統。`;
      bodyText = `當時我大腦的 CPU 顯然是短暫離線去下載更新了，才做出了如此缺乏情商的決定，請大人原諒我這個處理器速度緩慢的笨蛋。`;
    } else if (severity === 2) {
      intro = `向至高無上的${receiver}上奏：小的今天大腦神經元線路短路，這才幹出了${reason}的愚蠢情節。`;
      bodyText = `我的大腦被自己狠狠敲了一下，表示強烈抗議！我知道我的表現像個單核心運行的復古電腦，保證這次一定重新裝載您的「原諒補丁」。`;
    } else if (severity === 3) {
      intro = `十萬火急！小的罪大惡極，居然敢${reason}！這簡直是銀河系歷史上最嚴重的系統崩潰事故！`;
      bodyText = `我的罪行已經寫滿了鍵盤的每一顆按鍵。如果生氣會扣血，我現在的生命值（HP）已經被您的怒火給徹底清空了，急需您的一記「原諒摸摸頭」作為急救包！`;
    } else {
      intro = `（跪倒在地）稟告殿下，小的犯下了滔天大錯，竟然${reason}！我已經把自己的智商按在地上瘋狂摩擦了數百遍。`;
      bodyText = `我簡直是腦子進了珍珠奶茶！這錯犯得讓宇宙為之震驚、彗星為之撞地球。沒有您的赦免，我的人生基本上已經陷入了永無止境的藍屏當機畫面！`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) bodyText += '\n\n' + kowtow;
    
    if (compensation) {
      promise = `為了彌補我那退化的智商與過錯，小的特此呈上賠罪大禮：${compensation}！只求主子開恩、高抬貴手！`;
    } else {
      promise = '小的會立刻去升級我的情商系統，並加裝二十道防錯警報。求求你大人有大量，賞個笑臉吧！';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n跪求原諒的罪人 叩上`;
  }

  function generateBusiness(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `致 ${receiver}：\n\n關於日前因我方管理疏忽，導致${reason}一事，特以此函向您致上誠摯的歉意。`;
      bodyText = `本次事件確實暴露出我們在流程把關上的不足。我們對因此造成您的不便深感遺憾，並已於內部進行通報，加強日後督導工作。`;
    } else {
      intro = `致 ${receiver}：\n\n針對本次因我方嚴重疏失所導致的${reason}事件，造成您重大的困擾與權益受損，本人代表全體同仁致上最深切的歉意。`;
      bodyText = `此次事件情節嚴重，我們絕不推諉責任。目前已成立專案小組，針對問題源頭進行全面性技術分析與防堵，確保相同問題在未來絕對不再發生。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) bodyText += '\n\n' + kowtow;
    
    if (compensation) {
      promise = `為展現我們彌補的誠意，我們將採取以下應對與補償方案：${compensation}。期盼能降低您的損失，並重建您對我們的信心。`;
    } else {
      promise = '相關改善計畫與後續追蹤均已啟動，感謝您的包容與直言不諱，我們將持續改進以提升整體品質。';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n此致\n負責人 敬上`;
  }

  function generateDramatic(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity === 1) {
      intro = `天啊！我簡直是世界第一大笨蛋！我怎麼會${reason}？我這隻豬腦袋到底在想什麼！`;
      bodyText = `看到你嘴角稍微垂下來的那一刻，我的天空中所有星星都熄滅了。我已經在家裡痛打枕頭三千下，深刻檢討我的罪行！`;
    } else if (severity === 2) {
      intro = `（痛哭流涕）當我知道自己${reason}的那一秒，我的靈魂瞬間被抽乾了！夜晚的風好冷，我的心像死水一樣冰涼...`;
      bodyText = `我怎麼會讓你難過？這簡直比讓我去荒島求生還要痛苦。我寫下的每一個字，都是用我悔恨的眼淚揉捏而成的，我真的罪無可赦！`;
    } else if (severity === 3) {
      intro = `（雙膝跪地，撕心裂肺）我怎麼能這樣傷害你？我${reason}，這簡直是把我的靈魂放在火上烤！我的眼淚早就哭乾了，只剩下無盡的哀嚎...`;
      bodyText = `都是我不好，我不配吃飯，我不配呼吸新鮮空氣，我只配待在黑暗的角落裡發霉。只要你還在生氣，我的世界就是一片廢墟，沒有了你的原諒，我的人生將毫無光彩可言！`;
    } else {
      intro = `（土下座、嚎啕大哭）天理難容啊！我竟然${reason}！這簡直是神明對我最殘酷的極刑！沒有你的笑容，我吸進去的每一口空氣都是玻璃渣！`;
      bodyText = `我錯了，我大錯特錯，我罪該萬死！我甚至願意被發配到南極去餵企鵝，只要你能稍微減輕哪怕是一絲絲的憤怒。我的心早已碎成無數片，每一片都寫著「請原諒我」四個大字！`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) bodyText += '\n\n' + kowtow;
    
    if (compensation) {
      promise = `只要能換回你美麗的笑容，我願意做任何事情！我保證：${compensation}！求求你開恩看看我這顆卑微且傷痕累累的心吧！`;
    } else {
      promise = '求求你給我一條生路，用你的寬容來照亮我這個迷途的羔羊，我保證以後事事聽你的，絕不說半個不字！';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n一個失去靈魂的罪人 跪筆`;
  }

  function generateBrief(receiver, reason, compensation, severity) {
    let intro = `對不起，這次因為我${reason}，是我的不對。`;
    let bodyText = `造成了你的困擾，我沒有任何藉口，會好好反省。`;
    let promise = '';
    
    const kowtow = getKowtowPhrase();
    if (kowtow) bodyText += ' ' + kowtow;
    
    if (compensation) {
      promise = `我會負責處理好，${compensation}。`;
    } else {
      promise = '我會做出調整，保證不會再發生同樣的狀況。';
    }
    
    return `${intro}\n${bodyText}\n${promise}\n\n對不起。`;
  }

  function generateCute(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `嗚嗚... ${receiver}，人家真的知道錯了啦，我不應該${reason}的... (對手指)`;
      bodyText = `你不要不理人家嘛，沒有你理我，我整個人都要枯萎成一顆小香菇了。真的對不起嘛，原諒人家好不好？`;
    } else {
      intro = `（小狗眼閃爍）親愛的${receiver}！人家這一次不小心惹你生氣生氣，大笨蛋的我竟然${reason}... 嗚嗚，我的心已經碎成草莓果醬了...`;
      bodyText = `求求你不要生氣了嘛，主人～ 看在我這麼誠心、這麼軟萌的份上，原諒這個小笨蛋好不好？我已經在地上打滾好多圈了，沒有你我的世界就沒有彩色糖果了！`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n人家已經對著牆壁用我的小腦袋輕輕撞了 ${kowtowCount} 下了，額頭痛痛，需要你呼呼...`;
    }
    
    if (compensation) {
      promise = `為了賠罪，人家保證：${compensation}！可以嗎？`;
    } else {
      promise = '人家保證以後乖乖聽話，再也不惹你生氣了，啾咪🥺';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n求原諒的小寶貝 敬上`;
  }

  // Helper function to replace {receiver} properly
  function formatGeekString(str, receiver) {
    return str.replace(/{receiver}/g, receiver);
  }

  function generateGeek(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `Warning: RuntimeException detected! 在模組運行中發生了錯誤：${reason}。`;
      bodyText = `本機目前已啟動緊急 Debug 程序，正在檢查情感輸出日誌（Emotion Logs）。對此項編譯錯誤，開發者深表歉意。`;
    } else {
      intro = `Fatal Error: Critical Sincerity Overflow! 本核心因發生 ${reason} 導致執行緒鎖死（Deadlock），系統面臨崩潰邊緣。`;
      bodyText = `分析指出：本主機在與 {receiver} 的通訊協定中，因傳輸了錯誤封包而中斷連接。本機已清理 Cache，並準備了完整的修復補丁檔（Patch）等待部署。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n為重建連線協定，系統已在背景重複發送了 ${kowtowCount} 次 PING 封包，目前誠意封包發送成功率已達 ${multiplier}00%。`;
    }
    
    if (compensation) {
      promise = `後續重置與改善方案：${compensation}。請協助確認並執行指令 \`git commit -am "Sincere Apology"\`。`;
    } else {
      promise = '系統將自動升級防錯驗證機制，並重新啟動感情模組，等待您的連線請求。';
    }
    
    let result = `${intro}\n\n${bodyText}\n\n${promise}\n\nlocalhost:\\dev\\user> sss-apology.sh --force`;
    return formatGeekString(result, receiver);
  }

  function generateWuxia(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `閣下台鑒：在下今日魯莽行事，竟不慎${reason}，實在愧對大義，深感汗顏。`;
      bodyText = `在下生性粗疏，多蒙閣下往日照拂，此番思之，實無推脫之理。還請閣下寬宥在下這一回。`;
    } else {
      intro = `${receiver} 恩公在上：在下行事不周，竟做出${reason}這等荒唐之事！在下自知罪孽深重，無顏面對江湖同道...`;
      bodyText = `江湖路遠，知己難求。若無閣下寬恕，在下此生恐難心安。縱然赴湯蹈火，在下亦要在您面前負荊請罪，以明心跡。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n在下已於堂前九拜叩首共 ${kowtowCount} 遭（誠意大增），以表負荊之意，盼大俠海涵。`;
    }
    
    if (compensation) {
      promise = `若蒙閣下不棄，在下定當履行此諾以作補償：${compensation}。`;
    } else {
      promise = '此後在下定當痛改前非，日夜反省，絕不再犯此等過錯！';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n罪臣 負荊叩首`;
  }

  function generatePoetic(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `寫給${receiver}：微風穿過窗櫺，而我，卻因${reason}，在安靜的時光裡留下了難以抹去的微小陰霾。`;
      bodyText = `文字是多麼無力的載體，卻承載了我此刻如潮水般湧來的內疚。我深知自己給你的溫柔不夠，才讓委屈在你的眼底泛起漣漪。`;
    } else {
      intro = `寫給深愛的${receiver}：時間的河流淌過我們指尖，我卻任性地讓它結了冰。關於我${reason}的過錯，我像是個失落的行者，在黑夜中迷失了方向。`;
      bodyText = `如果原諒是一場春雨，我願在雨中靜靜等待你的赦免。我不企求痛苦的消逝，只希望文字的微光能觸碰到你心中的冰川，帶去一絲暖意。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n我已在寂靜的深夜裡默默向著你的方向合十致歉了 ${kowtowCount} 次，讓我的悔意寄託於晚風。`;
    }
    
    if (compensation) {
      promise = `如果還能有些許彌補的機會，我期盼能為你做這些：${compensation}。`;
    } else {
      promise = '願時間能溫柔地撫平我留下的傷痕，期待重見你微笑的那天。';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n紙短情長，伏祈珍重`;
  }

  function generateRap(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `Yo ${receiver}，這是我對你的道歉，沒錯這次是我做錯，碰了你的底線。因為我${reason}，確實有點太過瘋狂。`;
      bodyText = `我知道我的脾氣有時候真的太硬，但這次出包我絕對會完全認命。我不找理由，不找藉口，請你收下我這份真摯的手稿。`;
    } else {
      intro = `Check it out ${receiver}，這次問題有點大，因為我${reason}，讓你怒火在心裡不停地炸。我寫這段歌詞不為炫技，只為向你坦白我最真實的歉意。`;
      bodyText = `看著你生氣的臉龐，我的世界瞬間缺氧，在黑夜裡自我拷問，心臟不停地在發燙。我希望這次能把誤會徹底消除，讓我們重新走回正確的那條道路。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\nYeah，我已經對著節拍瘋狂磕頭 ${kowtowCount} 次，這誠意就像押韻，絕對沒有半點虛詞！`;
    }
    
    if (compensation) {
      promise = `為了給你賠罪，我送上這份福利清單：${compensation}！`;
    } else {
      promise = '我會把我的驕傲收起，把真心再次交出，保證下次一定會看清我的腳步。';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\nPeace & Love，只求原諒`;
  }

  function generateGreenTea(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `${receiver}，都是我不好，我不應該${reason}的。這一切都是我的錯，你千萬不要怪別人...`;
      bodyText = `我知道自己有很多不足，沒有你那麼溫柔體貼、完美無瑕。你千萬別氣壞了身體，那樣我會更加內疚自責的。`;
    } else {
      intro = `${receiver}，看到你這麼生氣，我的心都要碎了。都是因為我太笨了，才會不小心${reason}...像我這樣總是做錯事的人，你生氣也是應該的...`;
      bodyText = `真的對不起，我總是帶給你麻煩。如果你覺得不理我是對的，我會乖乖消失在你的視線裡，只要你開開心心的，我受點委屈、流點眼淚真的不算什麼，是我太不小心了...`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n為了讓你消氣，我已經默默流著淚叩首了 ${kowtowCount} 次，雖然額頭有點紅，但我知道這跟你的不開心比起來，根本微不足道...`;
    }
    
    if (compensation) {
      promise = `如果你願意原諒我的粗心，我會盡我所能補償你：${compensation}。`;
    } else {
      promise = '如果你還是討厭我，那我也會默默祝福你的，畢竟都是我太笨了...';
    }
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n委屈又自責的 敬上`;
  }

  function generatePhilosophical(receiver, reason, compensation, severity) {
    let intro = '';
    let bodyText = '';
    let promise = '';
    
    if (severity <= 2) {
      intro = `致 {receiver}：我們之間的衝突，本質上是主觀意志在客觀現實中的一次偏離。對於我{reason}的行為，我們需要進行現象學式的還原。`;
      bodyText = `道歉並非純粹的語言學遊戲，而是主體間性（Intersubjectivity）的重新確立。我承認我在這次行為中喪失了理性反思的能力，使我們陷入了暫時的失序。`;
    } else {
      intro = `致 {receiver}：我的過錯{reason}，構成了一次對我們共同建構的倫理主體性的破壞。這項實存的危機，促使我進行了深度的靈魂叩問。`;
      bodyText = `薩特曾說『他人即地獄』，但在我們的共同體中，失去你的認同才是我存在的最大虛無。我承認此項非理性決策所帶來的負面外部效應，並試圖藉由深刻的反省，重構我們之間的理性契約。`;
    }
    
    const kowtow = getKowtowPhrase();
    if (kowtow) {
      bodyText += `\n\n在此反省過程中，我已從存在主義視角出發，進行了 ${kowtowCount} 次主體性的重塑與叩頭致敬，試圖彌合主客體間的認知溝壑。`;
    }
    
    if (compensation) {
      promise = `為了解決這一倫理失衡，我承諾以下的實踐方案以作補償：${compensation}。`;
    } else {
      promise = '期盼我們能重回理性的哈伯瑪斯式溝通情境，重建彼此的理解與信任。';
    }
    
    // Replace placeholder {receiver} if any left from template strings
    intro = intro.replace(/{receiver}/g, receiver);
    bodyText = bodyText.replace(/{receiver}/g, receiver);
    
    return `${intro}\n\n${bodyText}\n\n${promise}\n\n理性主體的反思者 啟`;
  }

  // 6. Typing Effect Simulator
  function startTypingEffect(receiver, text) {
    // Clear speech if active
    stopSpeaking();
    
    // Clear any active typing timeouts
    if (typingTimeout) clearTimeout(typingTimeout);
    
    // Enable state buttons
    copyBtn.disabled = true;
    speakBtn.disabled = true;
    downloadBtn.disabled = true;
    generateBtn.disabled = true;
    genStatus.textContent = '產生中...';
    
    cardReceiverTxt.textContent = `${receiver}：`;
    cardBodyTxt.innerHTML = '';
    cardBodyTxt.classList.add('typing-cursor');
    
    let index = 0;
    const speed = text.length > 200 ? 5 : 15; // Speed up typing for very long text
    
    function type() {
      if (index < text.length) {
        // Render one character (or space) at a time
        cardBodyTxt.textContent += text.charAt(index);
        index++;
        typingTimeout = setTimeout(type, speed);
      } else {
        // Finish typing
        cardBodyTxt.classList.remove('typing-cursor');
        genStatus.textContent = '生成完畢';
        generateBtn.disabled = false;
        copyBtn.disabled = false;
        speakBtn.disabled = false;
        downloadBtn.disabled = false;
        
        // Dynamic sincerity calculation
        const baseSincerity = 100;
        const totalSincerity = Math.min(Math.round(baseSincerity * multiplier), 9999);
        cardSincerityTxt.textContent = `誠意值: ${totalSincerity}%`;
        
        // Trigger confetti explosion on completion if high sincerity or catastrophe
        if ((kowtowCount > 5 || severitySlider.value === '4') && typeof confetti === 'function') {
          triggerCompletionConfetti();
        }
      }
    }
    
    type();
  }

  function triggerCompletionConfetti() {
    const end = Date.now() + 1.5 * 1000;
    const colors = ['#bb0000', '#ffffff', '#ffaa00', '#7c3aed'];

    (function frame() {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }

  // 7. Click Handlers
  generateBtn.addEventListener('click', () => {
    const receiver = receiverInput.value.trim() || '對方';
    currentGeneratedText = generateApologyText();
    
    // Set date
    const date = new Date();
    cardDateTxt.textContent = `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
    
    startTypingEffect(receiver, currentGeneratedText);
  });

  // 8. Copy to Clipboard
  copyBtn.addEventListener('click', () => {
    const fullText = `${cardReceiverTxt.textContent}\n\n${cardBodyTxt.textContent}\n\n${cardSincerityTxt.textContent}\n${cardDateTxt.textContent}`;
    
    navigator.clipboard.writeText(fullText).then(() => {
      // Temporary button state change
      const originalText = copyBtn.innerHTML;
      copyBtn.innerHTML = `
        <svg class="action-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
        <span>已複製！</span>
      `;
      copyBtn.style.color = '#10b981';
      copyBtn.style.borderColor = '#10b981';
      
      if (typeof confetti === 'function') {
        confetti({
          particleCount: 30,
          spread: 40,
          origin: { y: 0.8 }
        });
      }
      
      setTimeout(() => {
        copyBtn.innerHTML = originalText;
        copyBtn.style.color = '';
        copyBtn.style.borderColor = '';
      }, 2000);
    }).catch(err => {
      alert('複製失敗，請手動選取複製');
    });
  });

  // 9. Speech Synthesis (TTS) Features
  function populateVoiceList() {
    if (!synth) return;
    
    const voices = synth.getVoices();
    ttsVoiceSelect.innerHTML = '';
    
    // Default system option
    const defOpt = document.createElement('option');
    defOpt.textContent = '💻 系統預設中文語音';
    defOpt.value = 'default';
    ttsVoiceSelect.appendChild(defOpt);
    
    // Filter and sort Chinese voices first
    const chineseVoices = [];
    const otherVoices = [];
    
    voices.forEach(voice => {
      const name = voice.name.toLowerCase();
      const lang = voice.lang.toLowerCase();
      
      if (lang.includes('zh') || lang.includes('cmn') || lang.includes('zho') || name.includes('chinese') || name.includes('taiwan') || name.includes('mandarin')) {
        chineseVoices.push(voice);
      } else {
        otherVoices.push(voice);
      }
    });

    // Populate Chinese voices
    chineseVoices.forEach(voice => {
      const option = document.createElement('option');
      option.textContent = `🗣️ ${voice.name} (${voice.lang})`;
      option.value = voice.voiceURI;
      ttsVoiceSelect.appendChild(option);
    });

    // Add others just in case
    otherVoices.forEach(voice => {
      const option = document.createElement('option');
      option.textContent = `🌐 ${voice.name} (${voice.lang})`;
      option.value = voice.voiceURI;
      ttsVoiceSelect.appendChild(option);
    });
  }

  // Voices loaded async in some browsers
  populateVoiceList();
  if (synth && synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = populateVoiceList;
  }

  // Voice Settings Panel Toggle
  ttsToggle.addEventListener('click', () => {
    ttsSettingsPanel.classList.toggle('open');
  });

  ttsRate.addEventListener('input', (e) => {
    ttsRateVal.textContent = parseFloat(e.target.value).toFixed(1);
  });

  ttsPitch.addEventListener('input', (e) => {
    ttsPitchVal.textContent = parseFloat(e.target.value).toFixed(1);
  });

  function stopSpeaking() {
    if (synth && synth.speaking) {
      synth.cancel();
    }
    isSpeaking = false;
    speakText.textContent = '語音朗讀';
    speakBtn.classList.remove('active');
  }

  speakBtn.addEventListener('click', () => {
    if (!synth) {
      alert('您的瀏覽器不支援語音朗讀功能');
      return;
    }
    
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    
    const receiver = receiverInput.value.trim() || '對方';
    const textToSpeak = `${receiver}。${cardBodyTxt.textContent}`;
    
    currentUtterance = new SpeechSynthesisUtterance(textToSpeak);
    
    // Apply Settings
    const selectedVoiceURI = ttsVoiceSelect.value;
    if (selectedVoiceURI !== 'default') {
      const voice = synth.getVoices().find(v => v.voiceURI === selectedVoiceURI);
      if (voice) currentUtterance.voice = voice;
    }
    
    currentUtterance.rate = parseFloat(ttsRate.value);
    currentUtterance.pitch = parseFloat(ttsPitch.value);
    
    currentUtterance.onend = () => {
      stopSpeaking();
    };
    
    currentUtterance.onerror = () => {
      stopSpeaking();
    };
    
    isSpeaking = true;
    speakText.textContent = '停止播放';
    speakBtn.classList.add('active');
    
    synth.speak(currentUtterance);
  });

  // 10. Card Export Canvas Rendering
  downloadBtn.addEventListener('click', () => {
    const canvas = document.getElementById('card-canvas');
    const ctx = canvas.getContext('2d');
    
    // Set high-res dimensions for premium display card
    canvas.width = 1200;
    
    const severity = parseInt(severitySlider.value);
    let gradStart = '#f0fdf4';
    let gradEnd = '#f7fee7';
    let accent = '#059669';
    
    if (severity === 2) {
      gradStart = '#fffbeb';
      gradEnd = '#fef3c7';
      accent = '#d97706';
    } else if (severity === 3) {
      gradStart = '#fff5f5';
      gradEnd = '#ffe4e6';
      accent = '#e11d48';
    } else if (severity === 4) {
      gradStart = '#faf5ff';
      gradEnd = '#f3e8ff';
      accent = '#7c3aed';
    }

    const cardX = 80;
    const cardY = 80;
    const cardW = canvas.width - 160;
    const r = 24; // rounded corner radius
    
    const bodyContent = cardBodyTxt.textContent;
    const maxTextWidth = cardW - 120;
    const textLineHeight = 52;
    
    // Set font for accurate measurement first
    ctx.font = '30px "Inter", "Noto Sans TC"';
    
    // Measure text height dynamically
    const textHeight = calculateWrappedTextHeight(ctx, bodyContent, maxTextWidth, textLineHeight);
    
    // Dynamically calculate canvas height to prevent overlapping.
    // Minimum canvas height is 800px.
    // Height formula: cardY (80) + top-padding (140) + textHeight + bottom-padding (120) + card-bottom-margin (80)
    canvas.height = Math.max(800, textHeight + 420);
    const cardH = canvas.height - 160;
    
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, gradStart);
    grad.addColorStop(1, gradEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw soft spring ambient overlay glows (moving with dynamic height!)
    ctx.save();
    ctx.filter = 'blur(90px)';
    
    // Rose pink petal glow
    ctx.fillStyle = 'rgba(254, 205, 211, 0.5)';
    ctx.beginPath();
    ctx.arc(1000, 200, 320, 0, Math.PI * 2);
    ctx.fill();
    
    // Mint green petal glow
    ctx.fillStyle = 'rgba(187, 247, 208, 0.5)';
    ctx.beginPath();
    ctx.arc(200, canvas.height - 200, 250, 0, Math.PI * 2);
    ctx.fill();

    // Daisy yellow petal glow
    ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
    ctx.beginPath();
    ctx.arc(600, canvas.height / 2, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    
    // Draw elegant spring stationery card frame
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    
    ctx.beginPath();
    ctx.moveTo(cardX + r, cardY);
    ctx.lineTo(cardX + cardW - r, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + r);
    ctx.lineTo(cardX + cardW, cardY + cardH - r);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - r, cardY + cardH);
    ctx.lineTo(cardX + r, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - r);
    ctx.lineTo(cardX, cardY + r);
    ctx.quadraticCurveTo(cardX, cardY, cardX + r, cardY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Draw dynamic accent top bar
    ctx.fillStyle = accent;
    ctx.fillRect(cardX + 2, cardY + 2, cardW - 4, 6);
    
    // Draw decorative dots in the corners
    ctx.beginPath(); ctx.arc(cardX + 24, cardY + 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX + cardW - 24, cardY + 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX + 24, cardY + cardH - 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX + cardW - 24, cardY + cardH - 24, 6, 0, Math.PI * 2); ctx.fill();
    
    // Font setup
    ctx.textBaseline = 'top';
    
    // Render Receiver Title
    ctx.font = 'bold 36px "Inter", "Noto Sans TC"';
    ctx.fillStyle = accent;
    const receiverText = cardReceiverTxt.textContent;
    ctx.fillText(receiverText, cardX + 60, cardY + 60);
    
    // Render Card Body text with line wrapping (Charcoal color for light stationery)
    ctx.font = '30px "Inter", "Noto Sans TC"';
    ctx.fillStyle = '#2d3748';
    
    const wrapX = cardX + 60;
    const wrapY = cardY + 140;
    
    wrapCanvasText(ctx, bodyContent, wrapX, wrapY, maxTextWidth, textLineHeight);
    
    // Render Footer details (Sincerity Multiplier & Date) - positioned dynamically relative to cardH
    ctx.font = 'bold 24px "Inter", "Noto Sans TC"';
    ctx.fillStyle = accent;
    ctx.fillText(cardSincerityTxt.textContent, cardX + 60, cardY + cardH - 80);
    
    ctx.font = '24px "Inter", "Noto Sans TC"';
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'right';
    ctx.fillText(cardDateTxt.textContent, cardX + cardW - 60, cardY + cardH - 80);
    
    // Reset alignment
    ctx.textAlign = 'left';
    
    // Download image
    const dataURL = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `道歉信-${new Date().getTime()}.png`;
    link.href = dataURL;
    link.click();
  });

  // Canvas Wrap Text Helper
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const chars = text.split('');
    let line = '';
    
    for (let n = 0; n < chars.length; n++) {
      // Manual line break handling
      if (chars[n] === '\n') {
        ctx.fillText(line, x, y);
        line = '';
        y += lineHeight;
        continue;
      }
      
      let testLine = line + chars[n];
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = chars[n];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }

  // Canvas Wrap Text Height Calculator
  function calculateWrappedTextHeight(ctx, text, maxWidth, lineHeight) {
    const chars = text.split('');
    let line = '';
    let y = 0;
    
    for (let n = 0; n < chars.length; n++) {
      if (chars[n] === '\n') {
        line = '';
        y += lineHeight;
        continue;
      }
      
      let testLine = line + chars[n];
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      
      if (testWidth > maxWidth && n > 0) {
        line = chars[n];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    y += lineHeight; // account for the final line
    return y;
  }
});
