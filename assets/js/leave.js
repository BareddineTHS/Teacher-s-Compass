/* Leave and absence, in English and Arabic face to face (styles: assets/css/designs/31-leave.css, shared parts: two-languages.js).
   Every line was read against the official text named in the sources of its card, on the date in CHECKED. The Arabic keeps the words of the
   official texts. When a law changes: correct both languages, the source, and CHECKED. */
(function () {
  "use strict";
  var TC = window.TC, BI = window.TC_BI, root = document.getElementById("leaveBox");
  if (!TC || !BI || !root) return;
  var esc = TC.esc, CHECKED = ["1 January 2027", "فاتح يناير 2027"];
  var M = "https://www.mmsp.gov.ma/sites/default/files/", A = "https://adala.justice.gov.ma/api/uploads/";
  /* name, Arabic name, link, date and origin, the same in Arabic */
  var T = {
    sg: ["General civil service statute (Dahir 1.58.008), updated text", "النظام الأساسي العام للوظيفة العمومية (الظهير 1.58.008)، النص المحيّن", M + "2024-09/SGFP_06092024_Ar.pdf", "Ministry of Digital Transition and Administrative Reform, text updated 6 September 2024", "وزارة الانتقال الرقمي وإصلاح الإدارة، محيّن في 6 شتنبر 2024"],
    d1219: ["Decree 2.99.1219: sick leave and maternity leave", "المرسوم 2.99.1219: الرخص لأسباب صحية ورخصة الولادة", A + "2025/02/05/%D9%85%D8%B1%D8%B3%D9%88%D9%85%20%D8%B1%D9%82%D9%85%202.99.1219%20%D8%AA%D8%AD%D8%AF%D8%AF%20%D8%A8%D9%85%D9%88%D8%AC%D8%A8%D9%87%20%D9%83%D9%8A%D9%81%D9%8A%D8%A9%20%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D9%85%D9%82%D8%AA%D8%B6%D9%8A%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B8%D9%87%D9%8A%D8%B1%20%D8%A7%D9%84%D8%B4%D8%B1%D9%8A%D9%81%20%D8%B1%D9%82%D9%85%20008-1738749855819.pdf", "10 May 2000, Official Bulletin 4801", "10 ماي 2000، الجريدة الرسمية عدد 4801"],
    c8: ["Circular 8/2023 of the Head of Government: sick leave and maternity leave", "منشور رئيس الحكومة 8/2023: الرخص لأسباب صحية ورخصة الولادة", M + "2024-09/CirculaireChefGouvernement_N_8.pdf", "17 May 2023. The model medical certificate and the receipt are at the end", "17 ماي 2023. نموذج الشهادة الطبية والوصل في آخره"],
    d470: ["Decree 2.22.470: illnesses that give medium-term sick leave", "المرسوم 2.22.470: قائمة الأمراض التي تخول رخصة المرض المتوسطة الأمد", A + "2024/05/10/%D8%AA%D8%AD%D8%AF%D9%8A%D8%AF%20%D9%82%D8%A7%D8%A6%D9%85%D8%A9%20%D8%A7%D9%84%D8%A3%D9%85%D8%B1%D8%A7%D8%B6%20%D8%A7%D9%84%D8%AA%D9%8A%20%D8%AA%D8%AE%D9%88%D9%84%20%D8%A7%D9%84%D8%AD%D9%82%20%D9%81%D9%8A%20%D8%B1%D8%AE%D8%B5%D8%A9%20%D8%A7%D9%84%D9%85%D8%B1%D8%B6%20%D8%A7%D9%84%D9%85%D8%AA%D9%88%D8%B3%D8%B7%D8%A9%20%D8%A7%D9%84%D8%A3%D9%85%D8%AF-1715341152117.pdf", "3 August 2022, Official Bulletin 7119", "3 غشت 2022، الجريدة الرسمية عدد 7119"],
    l46: ["Law 46.24: full pay in medium and long-term sick leave", "القانون 46.24: الأجرة كاملة في رخص المرض المتوسطة والطويلة الأمد", M + "publications/Loi_N_46-24_03092024.pdf", "7 August 2024, Official Bulletin 7328 of 22 August 2024", "7 غشت 2024، الجريدة الرسمية عدد 7328 بتاريخ 22 غشت 2024"],
    l30: ["Law 30.22: paternity, kafala and breastfeeding", "القانون 30.22: الأبوة والكفالة والرضاعة", M + "publications/Loi_N_30-22_07092022.pdf", "11 August 2022, Official Bulletin 7122", "11 غشت 2022، الجريدة الرسمية عدد 7122"],
    d140: ["Decree 2.24.140: statute of the national education staff", "المرسوم 2.24.140: النظام الأساسي الخاص بموظفي التربية الوطنية", A + "2025/12/15/%D9%85%D8%B1%D8%B3%D9%88%D9%85%20%D8%B1%D9%82%D9%85%202.24.140%20%D9%81%D9%8A%20%D8%B4%D8%A3%D9%86%20%D8%A7%D9%84%D9%86%D8%B8%D8%A7%D9%85%20%D8%A7%D9%84%D8%A3%D8%B3%D8%A7%D8%B3%D9%8A%20%D8%A7%D9%84%D8%AE%D8%A7%D8%B5-1765810545330.pdf", "23 February 2024, text published by the Ministry of Justice", "23 فبراير 2024، النص المنشور من طرف وزارة العدل"],
    d0501: ["Decree 2.05.01: pilgrimage leave", "المرسوم 2.05.01: تنظيم أداء فريضة الحج", A + "2025/02/07/%D9%85%D8%B1%D8%B3%D9%88%D9%85%20%D8%B1%D9%82%D9%852.05.01%20%D8%B5%D8%A7%D8%AF%D8%B1%20%D9%81%D9%8A%2018%20%D9%85%D9%86%20%D8%B4%D9%88%D8%A7%D9%84%201427%20%2810%20%D9%86%D9%88%D9%81%D9%85%D8%A8%D8%B1%202006%29%20%D8%A8%D8%B4%D8%A3%D9%86%20%D8%AA%D9%86%D8%B8%D9%8A%D9%85%20%D8%A3%D8%AF%D8%A7%D8%A1%20%D9%81%D8%B1%D9%8A%D8%B6%D8%A9%20%D8%A7%D9%84%D8%AD%D8%AC-1738924085640.pdf", "10 November 2006, Official Bulletin 5484", "10 نونبر 2006، الجريدة الرسمية عدد 5484"],
    d1215: ["Decree 2.99.1215: unpaid leave", "المرسوم 2.99.1215: الرخص بدون أجر", M + "2022-05/decret_2_99_1215.pdf", "10 May 2000, Official Bulletin 4801", "10 ماي 2000، الجريدة الرسمية عدد 4801"]
  };
  /* One card = icon, [title], [how long], [pay], [[English, Arabic] ...], sources [text, articles]. Everything is a pair: English, Arabic. */
  var G = [
    ["sick", ["You are ill", "الرخص لأسباب صحية"], [
      ["clock", ["Short sick leave", "رخصة المرض قصيرة الأمد"], ["Up to 6 months in any 12 months", "حتى 6 أشهر في كل 12 شهرا"], ["Full for 3 months, then half", "كاملة 3 أشهر ثم النصف"], [
        ["Your doctor's certificate states how long you need. Your administration grants this leave directly.", "تحدد الشهادة الطبية للطبيب المعالج مدة الرخصة، ويمنحها رئيس الإدارة مباشرة."],
        ["Family allowances stay whole during every kind of sick leave. “Full pay” here means the salary counted for your pension.", "تحتفظ بمجموع التعويضات العائلية في جميع حالات الرخص لأسباب صحية. والمقصود هنا بالأجرة الكاملة هو الأجرة المعتمدة في حساب المعاش."],
        ["To extend it, hand in a new certificate the same way.", "يتم تمديد الرخصة بنفس الكيفية التي مُنحت بها أول مرة: شهادة طبية جديدة."],
        ["Less than 3 months in a row: you go straight back to work. 3 months or more: bring a recovery certificate. Either way you sign the resumption record.", "أقل من 3 أشهر متتالية: تستأنف عملك مباشرة. 3 أشهر متتالية أو أكثر: تستأنفه بمجرد تقديم شهادة الشفاء. وفي الحالتين توقع محضر استئناف العمل."],
        ["You cannot do other paid work during this leave: your pay stops and what you received must be returned.", "لا يجوز لك أن تمارس نشاطا يدر عليك مدخولا خلال الرخصة: يوقف صرف أجرتك وترجع المبالغ التي تقاضيتها."]], [["sg", "39, 42, 43"], ["d1219", "1, 2, 20, 22, 25"], ["c8", ""]]],
      ["pulse", ["Medium-term sick leave", "رخصة المرض متوسطة الأمد"], ["Up to 3 years", "حتى 3 سنوات"], ["Full", "كاملة"], [
        ["For illnesses on an official list, such as tuberculosis, stroke, multiple sclerosis, heart attack, severe heart failure, kidney failure with dialysis, chronic disabling rheumatism or Crohn's disease. Open the decree for the full list.", "لأمراض محددة في قائمة رسمية، منها: السل، والحوادث الوعائية الدماغية، والتصلب اللويحي، واحتشاء عضل القلب، والقصور القلبي الشديد، والقصور الكلوي الذي يستلزم تصفية الكلى، والروماتيزمات المزمنة المعيقة، وداء كرون. افتح المرسوم للاطلاع على القائمة كاملة."],
        ["The certificate must say clearly that your condition calls for this leave. Same deadline as for short leave.", "يجب أن تشير الشهادة الطبية صراحة إلى أن وضعيتك الصحية تستدعي هذه الرخصة، وفي نفس أجل الرخصة القصيرة."],
        ["Your administration sends the file to the health council within 10 days. The council decides within 30 days.", "تعرض الإدارة حالتك على المجلس الصحي داخل أجل أقصاه 10 أيام، ويبت فيها في مدة أقصاها 30 يوما."],
        ["It is granted for 3 or 6 months at a time.", "تُمنح على فترات من 3 أو 6 أشهر."],
        ["Full pay for all 3 years since Law 46.24, published on 22 August 2024. Before that, the third year was at half pay, and some French copies of the statute still show the old rule.", "الأجرة كاملة طوال السنوات الثلاث منذ القانون 46.24 المنشور في 22 غشت 2024. وكانت قبله تُخفض إلى النصف في السنة الثالثة، وما زالت بعض النسخ الفرنسية من النظام الأساسي تورد القاعدة القديمة."]], [["sg", "43 bis"], ["d470", "1"], ["d1219", "6-9"], ["l46", ""]]],
      ["shield", ["Long-term sick leave", "رخصة المرض طويلة الأمد"], ["Up to 5 years", "حتى 5 سنوات"], ["Full", "كاملة"], [
        ["Only for: cancers, leprosy, AIDS, paralysis of the four limbs, transplant of a vital organ, chronic psychosis, severe personality disorders, neurocognitive disorders.", "للأمراض التالية فقط: الإصابات السرطانية، الجذام، داء فقدان المناعة المكتسب (السيدا)، شلل الأطراف الأربعة، زرع عضو حيوي، الذهان المزمن، الاضطرابات الخطيرة في الشخصية، الاضطرابات العصبية المعرفية أو الإدراكية."],
        ["Same steps as medium-term leave: a clear certificate, then the health council.", "نفس مسطرة الرخصة المتوسطة الأمد: شهادة طبية صريحة، ثم موافقة المجلس الصحي."],
        ["Full pay for all 5 years since Law 46.24, published on 22 August 2024. Before that, the last 2 years were at half pay, and some French copies of the statute still show the old rule.", "الأجرة كاملة طوال السنوات الخمس منذ القانون 46.24 المنشور في 22 غشت 2024. وكانت قبله تُخفض إلى النصف في السنتين الأخيرتين، وما زالت بعض النسخ الفرنسية من النظام الأساسي تورد القاعدة القديمة."]], [["sg", "44"], ["d1219", "6-9"], ["l46", ""]]],
      ["bag", ["Illness or accident caused by work", "مرض أو إصابة بسبب العمل"], ["Until you can work again", "إلى أن تستأنف عملك"], ["Full", "كاملة"], [
        ["Your certificate must state the link between the illness or injury and your work. Same deadline: 2 working days, 3 in rural areas.", "يجب أن تشير الشهادة الطبية صراحة إلى العلاقة بين المرض أو الإصابة والعمل الذي تزاوله. ونفس الأجل: يومان من أيام العمل، و3 أيام بالوسط القروي."],
        ["After an accident, you or your family hand in a file: a statement of what happened, the police or gendarmerie report and witness statements if there are any, the first medical certificate, any extension, then the recovery certificate.", "بعد الحادثة، تقدم أنت أو ذووك ملفا يضم: تصريحا بظروف الحادثة، ومحضر الشرطة أو الدرك وشهادة الشهود عند الاقتضاء، والشهادة الطبية للمعاينة الأولية، وشهادة تمديد الرخصة إن اقتضى الحال، ثم شهادة الشفاء."],
        ["Treatment costs are paid back by your administration.", "تسترجع من الإدارة صوائر العلاج والأتعاب الطبية."],
        ["Until the decision is made, you are placed on short sick leave, then your situation is settled.", "في انتظار البت في حالتك، تُخول رخصة مرض قصيرة الأمد، ثم تُسوى وضعيتك النهائية."]], [["sg", "45"], ["d1219", "10-14"]]]]],
    ["family", ["A child arrives", "الولادة والأبوة والكفالة"], [
      ["heart", ["Maternity leave", "رخصة الولادة"], ["14 weeks", "14 أسبوعا"], ["Full", "كاملة"], [
        ["Give your administration a medical certificate in the 3rd, 6th and 8th months. The last one gives the expected date of birth.", "قدمي لإدارتك شهادة طبية في الشهر الثالث والسادس والثامن من الحمل. ويبين في الشهادة الأخيرة التاريخ المفترض للوضع."],
        ["Leave starts 4 weeks before the expected date.", "تبدأ الرخصة 4 أسابيع قبل التاريخ المقدر للوضع."],
        ["The same leave applies to a stillbirth or a miscarriage from the 7th month, but the circular says this right is lost if the pregnancy certificates were not handed in.", "تُخول نفس الرخصة عند وضع مولود ميت أو إجهاض طبيعي ابتداء من الشهر السابع، لكن المنشور ينص على سقوط هذا الحق إذا لم تقدم شهادات الحمل."]], [["sg", "46"], ["d1219", "15, 16, 18"], ["c8", ""]]],
      ["drop", ["Breastfeeding hour", "رخصة الرضاعة"], ["1 hour a day, until the child is 24 months old", "ساعة واحدة في اليوم إلى أن يبلغ الطفل 24 شهرا"], ["Paid", "مؤدى عنها"], [
        ["It starts when the maternity or kafala leave ends.", "تبتدئ من تاريخ استنفاد رخصة الولادة أو الكفالة."],
        ["Your administration sets the time according to your wish, as long as the service keeps running.", "تحدد الإدارة أوقاتها بناء على رغبتك، دون الإخلال بحسن سير المرفق."]], [["sg", "46"], ["l30", ""]]],
      ["man", ["Paternity leave", "رخصة الأبوة"], ["15 days in a row", "15 يوما متصلة"], ["Paid", "مؤدى عنها"], [
        ["It starts on the day the child is born.", "تبتدئ من تاريخ ولادة الطفل."]], [["sg", "46"], ["l30", ""]]],
      ["home", ["Kafala leave", "رخصة الكفالة"], ["14 weeks for women, 15 days in a row for men", "14 أسبوعا للموظفة، و15 يوما متصلة للموظف"], ["Full for women, paid for men", "كاملة للموظفة، ومؤدى عنها للموظف"], [
        ["For a child under 24 months taken in under the legal kafala procedure.", "لكفالة طفل تقل سنه عن 24 شهرا، أُسندت طبقا للنصوص الجاري بها العمل."],
        ["It starts on the day the kafala order is carried out.", "تبتدئ من تاريخ تنفيذ الأمر الصادر بإسناد الكفالة."]], [["sg", "46"], ["l30", ""]]]]],
    ["admin", ["Holidays and time off", "الرخص الإدارية"], [
      ["sun", ["Annual leave", "الرخصة السنوية"], ["The end-of-year school holidays", "عطلة نهاية السنة الدراسية"], ["Paid", "مؤدى عنها"], [
        ["You take it during the end-of-year holidays, whose dates are set by a ministerial order.", "تستفيد منها خلال عطلة نهاية السنة الدراسية التي تحدد بقرار للسلطة الحكومية المكلفة بالتربية الوطنية."],
        ["It is one month. Teaching staff may take more than a month during these holidays, unless they have administrative duties.", "مدتها شهر. ويسمح لأطر التدريس بأكثر من شهر خلال هذه العطلة، ما عدا المكلفين منهم بمهام إدارية."]], [["d140", "71"]]],
      ["day", ["Leave for family or serious reasons", "رخصة استثنائية لأسباب عائلية أو خطيرة"], ["Up to 10 days", "حتى 10 أيام"], ["Full", "كاملة"], [
        ["For family reasons or serious and exceptional reasons, with something that proves them.", "لمن يدلي بمبررات عائلية أو بأسباب خطيرة واستثنائية."],
        ["It is not taken from your annual leave.", "لا تدخل في حساب الرخصة السنوية."],
        ["The text says it “may” be granted, so the decision belongs to your administration.", "يقول النص «يجوز»، فالقرار يعود إلى إدارتك."]], [["sg", "41 (3)"]]],
      ["cube", ["Pilgrimage leave", "رخصة أداء فريضة الحج"], ["2 months, once in your career", "شهران، مرة واحدة في الحياة الإدارية"], ["Full", "كاملة"], [
        ["You have no right to annual leave in the same year.", "لا حق لك في الرخصة السنوية خلال السنة نفسها."],
        ["When it ends, give your administration a certified copy of your passport. Without it, you must return the pay you received.", "فور انتهائها، قدم لإدارتك نسخة طبق الأصل من جواز سفرك لإثبات أداء الفريضة، وإلا وجب عليك إرجاع الأجرة التي صُرفت لك."]], [["sg", "41 (4)"], ["d0501", "1, 4"]]],
      ["coin", ["Unpaid leave", "رخصة بدون أجر"], ["1 month, once every 2 years", "شهر واحد، مرة كل سنتين"], ["None", "بدون أجر"], [
        ["You ask for it, and it needs your administration's agreement. The month cannot be split.", "تُمنح بطلب منك وبعد موافقة رئيس الإدارة، وهي غير قابلة للتقسيط."],
        ["You keep your rights to promotion and retirement. The pension contribution is taken from the next month's pay.", "تحتفظ بجميع حقوقك في الترقية والتقاعد. ويُخصم الاقتطاع برسم التقاعد من أجرة الشهر الموالي."]], [["sg", "46 bis"], ["d1215", "1, 2"]]]]]];
  var FIRST = [
    ["Certificate within 2 working days", "3 working days if you work in a rural area. Hand in the original and take the receipt, or send it by registered post: the postmark counts.", "الشهادة الطبية في أجل يومين من أيام العمل", "3 أيام من أيام العمل إذا كنت تعمل بالوسط القروي. قدم الأصل وتسلم الوصل، أو أرسله بالبريد المضمون: يُعتد حينها بتاريخ الختم البريدي."],
    ["Write your address on the back", "The address where you will stay during the leave, even if it is your usual home. A medical or administrative check can take place there.", "اكتب عنوانك على ظهر الشهادة", "عنوان محل إقامتك خلال الرخصة، ولو كان عنوانك المعتاد. ويمكن للإدارة أن تجري به مراقبة طبية أو إدارية."],
    ["Keep copies", "The certificate, the stamped prescriptions and any test results. If you are late without a compelling reason, the days before you handed in the certificate can be taken from your pay.", "احتفظ بنسخ من وثائقك", "الشهادة، والوصفات المختومة، ونتائج التحاليل إن وجدت. وإذا تأخرت دون ظرف قاهر، يجوز أن تُخصم من أجرتك المدة الفاصلة بين تاريخ غيابك وتاريخ الإدلاء بالشهادة."]];
  /* articles in Arabic: "43 bis" = 43 المكرر, "6-9" = من 6 إلى 9 */
  function arArt(k, a) { var law = k === "sg" ? "الفصل" : "المادة", many = /,|-/.test(a); return (many ? (k === "sg" ? "الفصول" : "المواد") : law) + " " + a.replace(/ bis/g, " المكرر").replace(/(\d+)-(\d+)/g, "من $1 إلى $2").replace(/, /g, "، "); }
  function src(list) {
    return BI.pair(
      '<b>Official text</b> ' + list.map(function (s) { var t = T[s[0]]; return '<a href="' + t[2] + '" target="_blank" rel="noopener">' + esc(t[0].split(":")[0].split(",")[0]) + "</a>" + (s[1] ? ", art. " + s[1].replace("-", " to ") : ""); }).join(" · "),
      '<b>السند</b> ' + list.map(function (s) { var t = T[s[0]]; return '<a href="' + t[2] + '" target="_blank" rel="noopener">' + esc(t[1].split(":")[0].split("،")[0]) + "</a>" + (s[1] ? "، " + arArt(s[0], s[1]) : ""); }).join(" · "), "lv-src");
  }
  function side(c, i) {
    var w = i ? ["المدة", "الأجرة"] : ["How long", "Pay"];
    return '<span class="lv-side ' + (i ? 'bi-ar ar" lang="ar" dir="rtl' : "bi-en") + '"><b class="bi-t">' + esc(c[1][i]) + '</b><span class="lv-pills"><span class="lv-p">' + BI.icon("clock") + "<i>" + w[0] + "</i>" + esc(c[2][i]) + '</span><span class="lv-p lv-pay">' + BI.icon("coin") + "<i>" + w[1] + "</i>" + esc(c[3][i]) + "</span></span></span>";
  }
  var n = 0;
  root.className += " bi";
  root.innerHTML = BI.bar() +
    '<div class="lv-first bi-frame bi-box">' + BI.head("Ill today? Three things first", "مريض اليوم؟ ثلاثة أمور أولا") +
    "<ol>" + FIRST.map(function (f, i) {
      return '<li><span class="lv-num" aria-hidden="true">' + (i + 1) + "</span>" + BI.pair('<b class="bi-t">' + esc(f[0]) + "</b>" + esc(f[1]), '<b class="bi-t">' + esc(f[2]) + "</b>" + esc(f[3])) + "</li>";
    }).join("") + "</ol>" + src([["d1219", "2, 3, 4, 21"], ["c8", ""]]) + "</div>" +
    G.map(function (g) {
      return '<section class="lv-group lv-' + g[0] + '">' + BI.head(esc(g[1][0]), esc(g[1][1])) + '<div class="lv-cards">' + g[2].map(function (c) {
        var id = "lv" + (++n);
        return '<div class="lv-card bi-frame bi-box"><h3><button type="button" class="lv-btn" aria-expanded="false" aria-controls="' + id + '">' + side(c, 0) + '<span class="lv-ic">' + BI.icon(c[0]) + "</span>" + side(c, 1) + "</button></h3>" +
          '<div class="lv-panel" id="' + id + '"><div class="lv-in"><ul>' + c[4].map(function (x, i) { return BI.pair(esc(x[0]), esc(x[1]), "lv-line\" style=\"--i:" + i, "li"); }).join("") + "</ul>" + src(c[5]) + "</div></div></div>";
      }).join("") + "</div></section>";
    }).join("") +
    '<section class="lv-group lv-law">' + BI.head("The official texts", "النصوص الرسمية") + '<div class="lv-texts bi-frame bi-box">' + Object.keys(T).map(function (k) {
      var t = T[k], a = function (x) { return '<a href="' + t[2] + '" target="_blank" rel="noopener">' + esc(x) + "</a>"; };
      return BI.pair(a(t[0]) + "<small>" + esc(t[3]) + "</small>", a(t[1]) + "<small>" + esc(t[4]) + "</small>");
    }).join("") + "</div>" +
    BI.pair("<b>Checked against these texts on " + CHECKED[0] + ".</b> This page explains them in plain words and does not replace them. The Arabic text is the one that counts. Seen something that has changed? <a href=\"#contact\">Tell me</a>.", "<b>روجعت على هذه النصوص في " + CHECKED[1] + ".</b> تشرح هذه الصفحة النصوص بلغة بسيطة ولا تعوضها، والنص العربي هو المرجع. لاحظت شيئا تغير؟ <a href=\"#contact\">أخبرني</a>.", "lv-note") + "</section>";
  BI.paint(); BI.rise(root, ".bi-box");
  root.addEventListener("click", function (e) {
    var b = e.target.closest(".lv-btn"); if (!b) return;
    var open = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", open);
    b.closest(".lv-card").classList.toggle("open", open);
  });
})();
