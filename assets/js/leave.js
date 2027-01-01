/* Leave and absence (styles: assets/css/designs/31-leave.css). Every line was read against the official text named in "s" on the date in CHECKED.
   When a law changes: correct the card, its source, and CHECKED. */
(function () {
  "use strict";
  var TC = window.TC, root = document.getElementById("leaveBox");
  if (!TC || !root) return;
  var esc = TC.esc, CHECKED = "1 January 2027";
  var M = "https://www.mmsp.gov.ma/sites/default/files/", A = "https://adala.justice.gov.ma/api/uploads/";
  var T = {
    sg: ["General civil service statute (Dahir 1.58.008), updated text", "النظام الأساسي العام للوظيفة العمومية", M + "2024-09/SGFP_06092024_Ar.pdf", "Ministry of Digital Transition and Administrative Reform, text updated 6 September 2024"],
    d1219: ["Decree 2.99.1219: sick leave and maternity leave", "المرسوم 2.99.1219", A + "2025/02/05/%D9%85%D8%B1%D8%B3%D9%88%D9%85%20%D8%B1%D9%82%D9%85%202.99.1219%20%D8%AA%D8%AD%D8%AF%D8%AF%20%D8%A8%D9%85%D9%88%D8%AC%D8%A8%D9%87%20%D9%83%D9%8A%D9%81%D9%8A%D8%A9%20%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D9%85%D9%82%D8%AA%D8%B6%D9%8A%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B8%D9%87%D9%8A%D8%B1%20%D8%A7%D9%84%D8%B4%D8%B1%D9%8A%D9%81%20%D8%B1%D9%82%D9%85%20008-1738749855819.pdf", "10 May 2000, Official Bulletin 4801"],
    c8: ["Circular 8/2023 of the Head of Government: sick leave and maternity leave", "منشور رئيس الحكومة 8/2023", M + "2024-09/CirculaireChefGouvernement_N_8.pdf", "17 May 2023. The model medical certificate and the receipt are at the end"],
    d470: ["Decree 2.22.470: illnesses that give medium-term sick leave", "المرسوم 2.22.470", A + "2024/05/10/%D8%AA%D8%AD%D8%AF%D9%8A%D8%AF%20%D9%82%D8%A7%D8%A6%D9%85%D8%A9%20%D8%A7%D9%84%D8%A3%D9%85%D8%B1%D8%A7%D8%B6%20%D8%A7%D9%84%D8%AA%D9%8A%20%D8%AA%D8%AE%D9%88%D9%84%20%D8%A7%D9%84%D8%AD%D9%82%20%D9%81%D9%8A%20%D8%B1%D8%AE%D8%B5%D8%A9%20%D8%A7%D9%84%D9%85%D8%B1%D8%B6%20%D8%A7%D9%84%D9%85%D8%AA%D9%88%D8%B3%D8%B7%D8%A9%20%D8%A7%D9%84%D8%A3%D9%85%D8%AF-1715341152117.pdf", "3 August 2022, Official Bulletin 7119"],
    l46: ["Law 46.24: full pay in medium and long-term sick leave", "القانون 46.24", M + "publications/Loi_N_46-24_03092024.pdf", "7 August 2024, Official Bulletin 7328 of 22 August 2024"],
    l30: ["Law 30.22: paternity, kafala and breastfeeding", "القانون 30.22", M + "publications/Loi_N_30-22_07092022.pdf", "11 August 2022, Official Bulletin 7122"],
    d140: ["Decree 2.24.140: statute of the national education staff", "المرسوم 2.24.140", A + "2025/12/15/%D9%85%D8%B1%D8%B3%D9%88%D9%85%20%D8%B1%D9%82%D9%85%202.24.140%20%D9%81%D9%8A%20%D8%B4%D8%A3%D9%86%20%D8%A7%D9%84%D9%86%D8%B8%D8%A7%D9%85%20%D8%A7%D9%84%D8%A3%D8%B3%D8%A7%D8%B3%D9%8A%20%D8%A7%D9%84%D8%AE%D8%A7%D8%B5-1765810545330.pdf", "February 2024, text published by the Ministry of Justice"],
    d0501: ["Decree 2.05.01: pilgrimage leave (in French)", "المرسوم 2.05.01", M + "2022-05/decret_2-05-01_fr.pdf", "10 November 2006, Official Bulletin 5484"],
    d1215: ["Decree 2.99.1215: unpaid leave", "المرسوم 2.99.1215", M + "2022-05/decret_2_99_1215.pdf", "10 May 2000, Official Bulletin 4801"]
  };
  /* title, Arabic name, how long, pay, what to know, source (text key, articles) */
  var G = [
    ["sick", "You are ill", [
      ["Short sick leave", "رخصة المرض قصيرة الأمد", "Up to 6 months in any 12 months", "Full for 3 months, then half", [
        "Your doctor's certificate states how long you need. Your administration grants this leave directly.",
        "Family allowances stay whole during every kind of sick leave. “Full pay” here means the salary counted for your pension.",
        "To extend it, hand in a new certificate the same way.",
        "Less than 3 months in a row: you go straight back to work. 3 months or more: bring a recovery certificate. Either way you sign the resumption record (محضر استئناف العمل).",
        "You cannot do other paid work during this leave: your pay stops and what you received must be returned."], [["sg", "39, 42, 43"], ["d1219", "1, 2, 20, 22, 25"], ["c8", ""]]],
      ["Medium-term sick leave", "رخصة المرض متوسطة الأمد", "Up to 3 years", "Full", [
        "For illnesses on an official list, such as tuberculosis, stroke, multiple sclerosis, heart attack, severe heart failure, kidney failure with dialysis, chronic disabling rheumatism or Crohn's disease. Open the decree for the full list.",
        "The certificate must say clearly that your condition calls for this leave. Same deadline as for short leave.",
        "Your administration sends the file to the health council (المجلس الصحي) within 10 days. The council decides within 30 days.",
        "It is granted for 3 or 6 months at a time.", "Full pay for all 3 years since Law 46.24, published on 22 August 2024. Before that, the third year was at half pay, and some French copies of the statute still show the old rule."], [["sg", "43 bis"], ["d470", "1"], ["d1219", "6 to 9"], ["l46", ""]]],
      ["Long-term sick leave", "رخصة المرض طويلة الأمد", "Up to 5 years", "Full", [
        "Only for: cancers, leprosy, AIDS, paralysis of the four limbs, transplant of a vital organ, chronic psychosis, severe personality disorders, neurocognitive disorders.",
        "Same steps as medium-term leave: a clear certificate, then the health council.",
        "Full pay for all 5 years since Law 46.24, published on 22 August 2024. Before that, the last 2 years were at half pay, and some French copies of the statute still show the old rule."], [["sg", "44"], ["d1219", "6 to 9"], ["l46", ""]]],
      ["Illness or accident caused by work", "مرض أو حادثة بسبب العمل", "Until you can work again", "Full", [
        "Your certificate must state the link between the illness or injury and your work. Same deadline: 2 working days, 3 in rural areas.",
        "After an accident, you or your family hand in a file: a statement of what happened, the police or gendarmerie report and witness statements if there are any, the first medical certificate, any extension, then the recovery certificate.",
        "Treatment costs are paid back by your administration.",
        "Until the decision is made, you are placed on short sick leave, then your situation is settled."], [["sg", "45"], ["d1219", "10 to 14"]]]]],
    ["family", "A child arrives", [
      ["Maternity leave", "رخصة الولادة", "14 weeks", "Full", [
        "Give your administration a medical certificate in the 3rd, 6th and 8th months. The last one gives the expected date of birth.",
        "Leave starts 4 weeks before the expected date.",
        "The same leave applies to a stillbirth or a miscarriage from the 7th month, but the circular says this right is lost if the pregnancy certificates were not handed in."], [["sg", "46"], ["d1219", "15, 16, 18"], ["c8", ""]]],
      ["Breastfeeding hour", "رخصة الرضاعة", "1 hour a day, until the child is 24 months old", "Paid", [
        "It starts when the maternity or kafala leave ends.",
        "Your administration sets the time according to your wish, as long as the service keeps running."], [["sg", "46"], ["l30", ""]]],
      ["Paternity leave", "رخصة الأبوة", "15 days in a row", "Paid", [
        "It starts on the day the child is born."], [["sg", "46"], ["l30", ""]]],
      ["Kafala leave", "رخصة الكفالة", "14 weeks for women, 15 days in a row for men", "Full or paid", [
        "For a child under 24 months taken in under the legal kafala procedure.",
        "It starts on the day the kafala order is carried out."], [["sg", "46"], ["l30", ""]]]]],
    ["admin", "Holidays and time off", [
      ["Annual leave", "الرخصة السنوية", "The end-of-year school holidays", "Paid", [
        "You take it during the end-of-year holidays, whose dates are set by a ministerial order.",
        "It is one month. Teaching staff may take more than a month during these holidays, unless they have administrative duties."], [["d140", "71"]]],
      ["Leave for family or serious reasons", "رخصة استثنائية", "Up to 10 days", "Full", [
        "For family reasons or serious and exceptional reasons, with something that proves them.",
        "It is not taken from your annual leave.",
        "The text says it “may” be granted, so the decision belongs to your administration."], [["sg", "41 (3)"]]],
      ["Pilgrimage leave", "رخصة أداء فريضة الحج", "2 months, once in your career", "Full", [
        "You have no right to annual leave in the same year.",
        "When it ends, give your administration a certified copy of your passport. Without it, you must return the pay you received."], [["sg", "41 (4)"], ["d0501", "1, 4"]]],
      ["Unpaid leave", "رخصة بدون أجر", "1 month, once every 2 years", "None", [
        "You ask for it, and it needs your administration's agreement. The month cannot be split.",
        "You keep your rights to promotion and retirement. The pension contribution is taken from the next month's pay."], [["sg", "46 bis"], ["d1215", "1, 2"]]]]]];
  function src(s) { var t = T[s[0]]; return '<a href="' + t[2] + '" target="_blank" rel="noopener">' + esc(t[0].split(":")[0].split(",")[0]) + "</a>" + (s[1] ? ", art. " + s[1] : ""); }
  root.innerHTML =
    '<div class="lv-first"><h2>Ill today? Three things first</h2><ol>' +
      "<li><b>Certificate within 2 working days</b><span>3 working days if you work in a rural area. Hand in the original and take the receipt, or send it by registered post: the postmark counts.</span></li>" +
      "<li><b>Write your address on the back</b><span>The address where you will stay during the leave, even if it is your usual home. A medical or administrative check can take place there.</span></li>" +
      "<li><b>Keep copies</b><span>The certificate, the stamped prescriptions and any test results. If you are late without a compelling reason, the days before you handed in the certificate can be taken from your pay.</span></li></ol>" +
      '<p class="lv-src">' + [["d1219", "2, 3, 4, 21"], ["c8", ""]].map(src).join(" · ") + "</p></div>" +
    G.map(function (g) {
      return '<section class="lv-group lv-' + g[0] + '"><h2>' + esc(g[1]) + '</h2><div class="lv-cards">' + g[2].map(function (c) {
        return '<details class="lv-card"><summary><span class="lv-name"><b>' + esc(c[0]) + '</b><span class="ar" lang="ar">' + esc(c[1]) + '</span></span><span class="lv-fact"><i>How long</i>' + esc(c[2]) + '</span><span class="lv-fact"><i>Pay</i>' + esc(c[3]) + "</span></summary>" +
          '<div class="lv-more"><ul>' + c[4].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul><p class="lv-src">Official text: ' + c[5].map(src).join(" · ") + "</p></div></details>";
      }).join("") + "</div></section>";
    }).join("") +
    '<section class="lv-group"><h2>The official texts</h2><ul class="lv-texts">' + Object.keys(T).map(function (k) { var t = T[k]; return '<li><a href="' + t[2] + '" target="_blank" rel="noopener">' + esc(t[0]) + '</a><span class="ar" lang="ar">' + esc(t[1]) + "</span><small>" + esc(t[3]) + "</small></li>"; }).join("") + "</ul>" +
    '<p class="lv-note"><b>Checked against these texts on ' + CHECKED + ".</b> This page explains them in plain words and does not replace them. The Arabic text is the one that counts. Seen something that has changed? <a href=\"#contact\">Tell me</a>.</p></section>";
})();
