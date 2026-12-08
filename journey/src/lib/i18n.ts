"use client";

import { useEffect, useSyncExternalStore } from "react";
import { load, save } from "./storage";
import type { Station } from "./types";

/**
 * Arabic (default, RTL) and English (LTR).
 *
 * - UI strings live in STRINGS below, one key per string, Arabic and English side by side.
 * - Data wording (station texts, gates, rooms, dress code…) is translated by
 *   public/data/en.json, loaded with the other data files. Anything without an
 *   English entry falls back to Arabic, so new data never breaks the page.
 * - The choice is remembered on the device. Switching re-renders the whole
 *   journey and flips <html dir>.
 */
export type Lang = "ar" | "en";

const STRINGS = {
  // shell
  "app.university": { ar: "جامعة الملك فهد للبترول والمعادن", en: "King Fahd University of Petroleum & Minerals" },
  "app.title": { ar: "رحلة الخريج · الدفعة {batch}", en: "Class {batch} Journey" },
  "app.loading": { ar: "لحظات ونجهّز رحلتك", en: "Getting your journey ready" },
  "app.loadError": { ar: "ما قدرنا نحمّل البيانات", en: "We couldn't load the data" },
  "app.retry": { ar: "جرّب مرة ثانية", en: "Try again" },
  "lang.switch": { ar: "English", en: "العربية" },
  "lang.label": { ar: "اللغة", en: "Language" },
  "lang.short": { ar: "EN", en: "ع" },
  "lang.aria": { ar: "Switch to English", en: "التحويل للعربية" },
  "common.close": { ar: "إغلاق", en: "Close" },
  "common.back": { ar: "رجوع", en: "Back" },
  "common.wait": { ar: "لحظة…", en: "One moment…" },
  "common.continue": { ar: "كمّل", en: "Continue" },
  "common.today": { ar: "اليوم", en: "Today" },

  // onboarding
  "ob.step.gender": { ar: "الجنس", en: "Gender" },
  "ob.step.residence": { ar: "السكن", en: "Housing" },
  "ob.step.college": { ar: "الكلية", en: "College" },
  "ob.step.degree": { ar: "الدرجة", en: "Degree" },
  "ob.step.name": { ar: "الاسم", en: "Name" },
  "ob.stepOf": { ar: "الخطوة {n} من {total}", en: "Step {n} of {total}" },
  "ob.ceremony": { ar: "حفل تخرج الدفعة {batch} · {date}", en: "Class {batch} graduation · {date}" },
  "ob.title": { ar: "رحلتك لين يوم التخرج", en: "Your journey to graduation day" },
  "ob.lead4": { ar: "كل اللي يخصك، في وقته. أربعة أسئلة بس.", en: "Everything that's yours, when you need it. Just four questions." },
  "ob.lead5": { ar: "كل اللي يخصك، في وقته. خمسة أسئلة بس.", en: "Everything that's yours, when you need it. Just five questions." },
  "ob.start": { ar: "يلّا نبدأ", en: "Let's start" },
  "ob.private": { ar: "بياناتك تنحفظ في جهازك بس.", en: "Your answers stay on this device." },
  "ob.gender.q": { ar: "خريج ولا خريجة؟", en: "Are you a male or female graduate?" },
  "ob.gender.hint": { ar: "عشان نوريك أماكنك أنت.", en: "So we show you your own places." },
  "ob.gender.m": { ar: "خريج", en: "Male graduate" },
  "ob.gender.f": { ar: "خريجة", en: "Female graduate" },
  "ob.res.q.m": { ar: "ساكن في السكن؟", en: "Do you live on campus?" },
  "ob.res.q.f": { ar: "ساكنة في السكن؟", en: "Do you live on campus?" },
  "ob.res.hint": { ar: "مواقفك تختلف لو أنت ساكن بالجامعة.", en: "Your parking depends on whether you live on campus." },
  "ob.res.yes.m": { ar: "إيه، ساكن بالجامعة", en: "Yes, I live on campus" },
  "ob.res.yes.f": { ar: "إيه، ساكنة بالجامعة", en: "Yes, I live on campus" },
  "ob.res.no": { ar: "لا، أجي من برّا", en: "No, I commute" },
  "ob.college.q": { ar: "وش كليتك؟", en: "Which college?" },
  "ob.college.hint": { ar: "كل كلية لها مكانها ودورها.", en: "Each college has its own seats and turn." },
  "ob.degree.q": { ar: "وش درجتك؟", en: "Which degree?" },
  "ob.degree.hint": { ar: "تفرق في مكان جلوسك ومسيرتك.", en: "It decides where you sit and march." },
  "ob.level.B": { ar: "البكالوريوس", en: "Undergraduate" },
  "ob.level.G": { ar: "الدراسات العليا", en: "Graduate studies" },
  "ob.name.q": { ar: "اختر اسمك", en: "Pick your name" },
  "ob.name.hint": { ar: "عشان نعرف مقعدك ويوم روبك.", en: "So we know your seat and gown day." },
  "ob.name.search": { ar: "دوّر باسمك أو رقمك الجامعي", en: "Search by name or student ID" },
  "ob.name.none": { ar: "ما لقينا أسماء هنا. اكتب اسمك وكمّل.", en: "No names found here. Type your name and continue." },
  "ob.name.missing": { ar: "اسمي مو موجود", en: "My name isn't listed" },
  "ob.name.type": { ar: "اكتب اسمك", en: "Type your name" },

  // welcome
  "wel.ready": { ar: "رحلتك جاهزة", en: "Your journey is ready" },
  "wel.congrats": { ar: "مبروك يا {name}", en: "Congratulations, {name}" },
  "wel.ceremony": { ar: "حفلك {date}.", en: "Your ceremony is on {date}." },
  "wel.left": { ar: "باقي على الحفل", en: "Time to the ceremony" },
  "wel.college": { ar: "الكلية", en: "College" },
  "wel.zone": { ar: "منطقة الجلوس", en: "Seating zone" },
  "wel.march": { ar: "دور كليتك في المسيرة", en: "Your college's turn" },
  "wel.gate": { ar: "بوابة الدخول", en: "Entry gate" },
  "wel.open": { ar: "افتح رحلتي", en: "Open my journey" },
  "of": { ar: "{a} من {b}", en: "{a} of {b}" },

  // journey shell
  "j.mute": { ar: "كتم الصوت", en: "Mute" },
  "j.unmute": { ar: "تشغيل الصوت", en: "Unmute" },
  "j.menu": { ar: "القائمة", en: "Menu" },
  "j.done": { ar: "أنجزت {n} من {total} محطة", en: "{n} of {total} stations done" },
  "j.toCeremony": { ar: "حتى الحفل", en: "To the ceremony" },
  "j.viewingAt": { ar: "تشوف الرحلة بتاريخ", en: "Viewing the journey on" },
  "j.change": { ar: "غيّر", en: "Change" },
  "j.openWrap": { ar: "افتح ملخص رحلتك", en: "Open your journey wrap-up" },
  "j.prev": { ar: "المحطة السابقة", en: "Previous station" },
  "j.next": { ar: "المحطة التالية", en: "Next station" },
  "j.nextShort": { ar: "التالية", en: "Next" },
  "j.changeDate": { ar: "غيّر التاريخ", en: "Change date" },
  "j.backToday": { ar: "ارجع لمحطة اليوم", en: "Back to today's station" },
  "j.rail": { ar: "محطات الرحلة", en: "Journey stations" },

  // station card
  "st.open": { ar: "مفتوحة · تسكّر {when}", en: "Open · closes {when}" },
  "st.opens": { ar: "تفتح {when}", en: "Opens {when}" },
  "st.closed": { ar: "خلصت", en: "Closed" },
  "st.openNow": { ar: "مفتوحة", en: "Open" },
  "st.position": { ar: "{phase} · المحطة {n} من {total}", en: "{phase} · Station {n} of {total}" },
  "st.today": { ar: "محطة اليوم", en: "Today's station" },
  "st.todo": { ar: "وش تسوي؟", en: "What to do" },
  "st.bring": { ar: "وش تجيب معك؟", en: "What to bring" },
  "st.rules": { ar: "انتبه", en: "Heads up" },
  "st.forYou": { ar: "لك أنت", en: "Just for you" },
  "st.guests": { ar: "لضيوفك", en: "For your guests" },
  "st.nextDeadline": { ar: "الموعد الجاي", en: "Next deadline" },
  "st.source": { ar: "المصدر: {source}", en: "Source: {source}" },
  "st.markDone": { ar: "خلّصت هالمحطة", en: "Mark station done" },
  "st.isDone": { ar: "خلّصتها", en: "Done" },
  "st.unlocks": { ar: "تنفتح {when}", en: "Opens {when}" },
  "st.previewDay": { ar: "وريني إياها يوم تنفتح", en: "Show me it on its day" },
  "st.preview": { ar: "معاينة", en: "Preview" },
  "st.waitFor": { ar: "تقدر تشوفها الحين، وتنفتح لك أول ما تخلّص", en: "You can look now. It opens once you finish" },
  "st.album": { ar: "ألبوم الروب", en: "Gown album" },
  "st.albumDone": { ar: "استلمت روبك؟ صوّر لقطتك وشاركها مع دفعتك.", en: "Got your gown? Take a photo and share it with your class." },
  "st.albumTodo": { ar: "بعد ما تستلم روبك، صوّر لقطتك وشاركها مع دفعتك.", en: "Once you have your gown, take a photo and share it with your class." },
  "tk.time": { ar: "الاستقبال {reception} · الحفل {start}", en: "Doors {reception} · Ceremony {start}" },
  "tk.guestM": { ar: "ضيف", en: "Male guest" },
  "tk.guestF": { ar: "ضيفة", en: "Female guest" },
  "tk.guestGender": { ar: "جنس الضيف", en: "Guest gender" },
  "st.takeMe": { ar: "ودّني لها", en: "Take me there" },
  "st.afterStation": { ar: "تنفتح بعد المحطة {n}", en: "Opens after station {n}" },

  // journey extras
  "j.studio": { ar: "شخصيتي والزملاء", en: "My avatar and classmates" },
  "j.editAvatar": { ar: "عدّل شخصيتك", en: "Edit your avatar" },
  "j.myAvatar": { ar: "شخصيتي", en: "My avatar" },
  "j.previewAll": { ar: "وضع المعاينة: كل المحطات مفتوحة", en: "Preview mode: every station is open" },
  "j.lockAgain": { ar: "قفّلها", en: "Lock again" },
  "j.go": { ar: "يلّا", en: "Go" },
  "j.opened": { ar: "انفتحت المحطة {n}: {title}", en: "Station {n} is open: {title}" },
  "j.left": { ar: "باقي لك: {title}", en: "Still to do: {title}" },
  "j.cup": { ar: "سباق الكليات", en: "College race" },
  "j.boarding": { ar: "اركب، رايحين لمحطتك", en: "Hop on, heading to your station" },
  "wr.title": { ar: "ملخص رحلتك في البترول", en: "Your KFUPM journey, wrapped" },
  "wr.ready": { ar: "اسمك، كليتك، ليلتك بالأرقام، وكلمة أخيرة لك.", en: "Your name, your college, your night in numbers, and a last word for you." },
  "wr.locked": { ar: "خلّص هالمحطة وينفتح لك ملخص رحلتك.", en: "Finish this station to open your wrap-up." },
  "wr.cta": { ar: "شوف ملخصك", en: "See your wrap-up" },

  // countdown
  "cd.now": { ar: "حان الموعد", en: "It's time" },
  "cd.d": { ar: "يوم", en: "days" },
  "cd.h": { ar: "ساعة", en: "hrs" },
  "cd.m": { ar: "دقيقة", en: "min" },
  "cd.s": { ar: "ثانية", en: "sec" },

  // relative time
  "rel.in": { ar: "بعد {x}", en: "in {x}" },
  "rel.ago": { ar: "قبل {x}", en: "{x} ago" },

  // menu
  "menu.title": { ar: "رحلتي", en: "My journey" },
  "menu.card": { ar: "بطاقة دعوة لعائلتك", en: "Invitation card for your family" },
  "menu.cardHint": { ar: "فيها الموعد والمكان وبوابة العوائل.", en: "With the date, the venue and the family gate." },
  "menu.cardAlt": { ar: "بطاقة دعوة العائلة", en: "Family invitation card" },
  "menu.share": { ar: "شارك البطاقة", en: "Share the card" },
  "menu.shareTitle": { ar: "دعوة حفل التخرج", en: "Graduation invitation" },
  "menu.shareText": { ar: "يسعدني تشرفوني في حفل تخرجي في {venue}", en: "I'd be honoured to have you at my graduation at {venue}" },
  "menu.calendar": { ar: "مواعيدك في التقويم", en: "Your dates in your calendar" },
  "menu.addCal": { ar: "أضفها لتقويمك مع تذكير", en: "Add them with reminders" },
  "menu.edit": { ar: "عدّل بياناتي", en: "Edit my details" },

  // date tool
  "tm.hint": { ar: "شوف رحلتك في أي يوم.", en: "See your journey on any day." },
  "tm.viewing": { ar: "التاريخ اللي تشوفه", en: "Date you're viewing" },
  "tm.now": { ar: "الآن", en: "Now" },
  "tm.pick": { ar: "اختر التاريخ", en: "Pick a date" },
  "tm.reset": { ar: "ارجع لليوم", en: "Back to today" },
  "tm.p.verify": { ar: "التحقق من التخرج", en: "Graduation check" },
  "tm.p.gown": { ar: "استلام الزي", en: "Gown pickup" },
  "tm.p.rehearsal": { ar: "يوم البروفة", en: "Rehearsal day" },
  "tm.p.arrival": { ar: "يوم الحفل · الوصول", en: "Ceremony day · arrival" },
  "tm.p.during": { ar: "أثناء الحفل", en: "During the ceremony" },
  "tm.p.after": { ar: "بعد الحفل", en: "After the ceremony" },

  // feedback
  "fb.button": { ar: "ملاحظة", en: "Feedback" },
  "fb.aria": { ar: "أرسل ملاحظة للفريق", en: "Send feedback to the team" },
  "fb.title": { ar: "ملاحظتك تفرق", en: "Your note matters" },
  "fb.bug": { ar: "فيه مشكلة", en: "Something's wrong" },
  "fb.idea": { ar: "عندي فكرة", en: "I have an idea" },
  "fb.like": { ar: "عجبني", en: "I liked it" },
  "fb.kind": { ar: "نوع الملاحظة", en: "Kind of note" },
  "fb.what": { ar: "وش لاحظت؟", en: "What did you notice?" },
  "fb.ph.bug": { ar: "مثلًا: زر التذاكر ما يفتح على الآيفون", en: "e.g. the tickets button doesn't open on iPhone" },
  "fb.ph.idea": { ar: "مثلًا: ودي أشوف وين أصلي", en: "e.g. I'd like to see where to pray" },
  "fb.ph.like": { ar: "وش أكثر شي عجبك؟", en: "What did you like most?" },
  "fb.name": { ar: "اسمك (اختياري)", en: "Your name (optional)" },
  "fb.context": { ar: "نرسل معها الصفحة اللي أنت فيها ونوع جهازك، عشان نعرف وين المشكلة.", en: "We send the page you're on and your device type with it, so we can find the issue." },
  "fb.failed": { ar: "ما وصلت. تأكد من النت وجرّب مرة ثانية.", en: "It didn't send. Check your connection and try again." },
  "fb.sending": { ar: "نرسل...", en: "Sending..." },
  "fb.send": { ar: "أرسل", en: "Send" },
  "fb.sent": { ar: "وصلت، شكرًا لك", en: "Got it, thank you" },
  "fb.sentHint": { ar: "الفريق يشوفها ويشتغل عليها.", en: "The team will see it and work on it." },
  "fb.again": { ar: "أرسل ملاحظة ثانية", en: "Send another note" },

  // personal details
  "d.window": { ar: "فترة الاستلام", en: "Pickup window" },
  "d.location": { ar: "موقع الاستلام", en: "Pickup location" },
  "d.dress": { ar: "الزي المعتمد", en: "Approved dress" },
  "d.notAllowed": { ar: "غير مسموح", en: "Not allowed" },
  "d.parking": { ar: "موقفك", en: "Your parking" },
  "d.pickup": { ar: "محطة ركوب الحافلة", en: "Bus stop" },
  "d.gate": { ar: "بوابة الدخول", en: "Entry gate" },
  "d.exit": { ar: "مخرجك", en: "Your exit" },
  "d.place": { ar: "المكان", en: "Place" },
  "d.you": { ar: "بياناتك", en: "Your details" },
  "d.studentId": { ar: "الرقم الجامعي", en: "Student ID" },
  "d.gownDay": { ar: "يوم استلامك", en: "Your pickup day" },
  "d.gownDayLater": { ar: "بيطلع لك بعد اعتماد القائمة", en: "Shown once the list is approved" },
  "d.yourDay": { ar: "يومك", en: "Your day" },
  "d.invites": { ar: "دعواتك", en: "Your invitations" },
  "d.invites.1": { ar: "دعوتين لك من الحين", en: "Two invitations, yours now" },
  "d.invites.2": { ar: "الثالثة تنفتح بعد البروفة", en: "A third after the rehearsal" },
  "d.invites.3": { ar: "الرابعة تشتريها من Vibook", en: "A fourth you can buy on Vibook" },
  "d.time": { ar: "الموعد", en: "When" },
  "d.until": { ar: "{a} حتى {b}", en: "{a} to {b}" },
  "d.gather": { ar: "نقطة تجمعك", en: "Your gathering point" },
  "d.gatherBy": { ar: "{place} قبل {time}", en: "{place} by {time}" },
  "d.zone": { ar: "منطقتك", en: "Your zone" },
  "d.rowSeat": { ar: "الصف والمقعد", en: "Row and seat" },
  "d.rowSeatV": { ar: "الصف {row}، المقعد {seat}", en: "Row {row}, seat {seat}" },
  "d.group": { ar: "مجموعتك", en: "Your group" },
  "d.turn": { ar: "دور كليتك", en: "Your college's turn" },
  "d.after": { ar: "تمشي بعد", en: "You walk after" },
  "d.before": { ar: "يمشون بعدك", en: "Walking after you" },
  "d.stop": { ar: "أقرب محطة باص", en: "Nearest bus stop" },

  // visuals
  "v.list": { ar: "قائمة خريجي الدفعة 57", en: "Class 57 graduates list" },
  "v.name": { ar: "الاسم", en: "Name" },
  "v.college": { ar: "الكلية", en: "College" },
  "v.degree": { ar: "الدرجة", en: "Degree" },
  "v.batch": { ar: "الدفعة", en: "Class" },
  "v.yourDay": { ar: "يومك", en: "Yours" },
  "v.april": { ar: "أبريل", en: "April" },
  "v.pickupAt": { ar: "موقع الاستلام", en: "Pickup location" },
  "v.tbd": { ar: "بيتحدد بعدين", en: "To be announced" },
  "v.bringId": { ar: "جيب بطاقتك الجامعية", en: "Bring your university ID" },
  "v.rehearsal.place": { ar: "تعرف مكانك بالمسيرة", en: "Learn your place in the march" },
  "v.bring": { ar: "معك", en: "Bring" },
  "v.bringIdShort": { ar: "البطاقة الجامعية", en: "University ID" },
  "v.rehearsal.why": { ar: "لو حضرت", en: "If you attend" },
  "v.rehearsal.invite": { ar: "تاخذ دعوة زيادة", en: "Get an extra invitation" },
  "v.bus.board": { ar: "تركب من هنا", en: "Board here" },
  "v.bus.alight": { ar: "تنزل هنا", en: "Get off here" },
  "v.bus.stadium": { ar: "الاستاد · {gate}", en: "Stadium · {gate}" },
  "v.bus.mine": { ar: "محطتك", en: "Your stop" },
  "v.bus.first": { ar: "أول باص", en: "First bus" },
  "v.bus.last": { ar: "آخر تجمّع", en: "Last gathering" },
  "v.map.lot": { ar: "موقفك", en: "Your parking" },
  "v.map.far": { ar: "بعيد عن الاستاد؟ اركب الباص.", en: "Far from the stadium? Take the bus." },
  "v.map.aria": { ar: "خريطة المواقف القريبة من الاستاد", en: "Map of the parking lots near the stadium" },
  "v.map.stadium": { ar: "الاستاد", en: "Stadium" },
  "v.map.gather": { ar: "تجمّعك · {place}", en: "Gather · {place}" },
  "v.map.nearest": { ar: "أقرب المواقف", en: "Nearest lots" },
  "v.map.gate": { ar: "بوابة الخريجين (3)", en: "Graduates' gate (3)" },
  "v.map.gatherBy": { ar: "تجمّعك قبل {time}", en: "Gather by {time}" },
  "v.map.traffic": { ar: "شوف زحمة يوم الحفل", en: "See ceremony-day traffic" },
  "v.tr.allowed": { ar: "المواقف المسموحة لك", en: "Lots you may use" },
  "v.tr.stop": { ar: "أقرب محطة باص من موقفك · {line}", en: "Nearest bus stop from your lot · {line}" },
  "v.tr.notRes.m": { ar: "مو ساكن؟", en: "Not on campus?" },
  "v.tr.notRes.f": { ar: "مو ساكنة؟", en: "Not on campus?" },
  "v.tr.isRes.m": { ar: "ساكن بالجامعة؟", en: "Live on campus?" },
  "v.tr.isRes.f": { ar: "ساكنة بالجامعة؟", en: "Live on campus?" },
  "v.tr.differs": { ar: "مواقفك تختلف حسب سكنك.", en: "Your lots depend on where you live." },

  // stadium
  "sd.loading": { ar: "لحظات ونجهّز الاستاد", en: "Getting the stadium ready" },
  "sd.arrival": { ar: "طريقك للاستاد", en: "Your way to the stadium" },
  "sd.arrival.h": { ar: "من التجمع للبوابة الشرقية", en: "From the gathering point to the east gate" },
  "sd.seat": { ar: "مقعدك", en: "Your seat" },
  "sd.seat.h": { ar: "قرّب ولفّ لين تلقى كليتك", en: "Zoom and turn to find your college" },
  "sd.march": { ar: "محاكاة المسيرة", en: "March preview" },
  "sd.march.h": { ar: "العلامة الذهبية هي أنت", en: "The gold marker is you" },
  "sd.exit": { ar: "طريق الطلعة", en: "Your way out" },
  "sd.exit.h": { ar: "من مقعدك لمخرجك", en: "From your seat to your exit" },
  "sd.gateSeat": { ar: "من البوابة لمقعدك", en: "Gate to seat" },
  "sd.gateSeat.h": { ar: "من التجمع، للبوابة الشرقية، لين مقعدك", en: "From gathering, through the east gate, to your seat" },
  "sd.night": { ar: "ليل", en: "Night" },
  "sd.day": { ar: "نهار", en: "Day" },
  "sd.view": { ar: "طريقة العرض", en: "View" },
  "sd.cert": { ar: "هنا تمر قدّام المنصة", en: "This is where you pass the stage" },
  "sd.play": { ar: "تشغيل", en: "Play" },
  "sd.pause": { ar: "إيقاف", en: "Pause" },
  "sd.progress": { ar: "تقدم المحاكاة", en: "Preview progress" },
  "sd.order": { ar: "ترتيب {group} في المسيرة", en: "{group} march order" },
  "sd.yourCollege": { ar: "كليتك", en: "Your college" },
  "sd.2d": { ar: "مخطط الاستاد ثنائي الأبعاد", en: "2D stadium plan" },
  "sd.you": { ar: "أنت", en: "You" },
  "sd.zoomIn": { ar: "تكبير", en: "Zoom in" },
  "sd.zoomOut": { ar: "تصغير", en: "Zoom out" },
  "sd.toSeat": { ar: "انتقل إلى مقعدي", en: "Go to my seat" },
  "sd.top": { ar: "شوف من فوق", en: "View from above" },
  "sd.walk": { ar: "امشِ معي", en: "Walk with me" },
  "sd.takeMe": { ar: "وديني لمقعدي", en: "Take me to my seat" },
  "sd.guideFrom": { ar: "من البوابة 3 لمقعدك", en: "From gate 3 to your seat" },
  "sd.mabrook": { ar: "مبروك {name}", en: "Congrats, {name}" },
  "sd.gate3": { ar: "البوابة 3", en: "Gate 3" },
  "sd.stop": { ar: "وقّف", en: "Stop" },
  "sd.arrived": { ar: "وصلت مقعدك", en: "You are at your seat" },
  "sd.again": { ar: "أعد الجولة", en: "Walk it again" },
  "sd.ok": { ar: "تمام", en: "OK" },
  "sd.drag": { ar: "اسحب ولفّ · قرّب بأصبعين", en: "Drag to turn · pinch to zoom" },
  "sd.gatherAt": { ar: "تجمّعك: {place}", en: "Gather: {place}" },
  "sd.certPoint": { ar: "قدّام المنصة", en: "Past the stage" },
  "sd.certShort": { ar: "المنصة", en: "Stage" },
  "sd.screen.congrats": { ar: "مبروك", en: "Congratulations" },
  "sd.screen.title": { ar: "حفل تخرج الدفعة 57", en: "Class 57 Graduation" },
  "sd.screen.uni": { ar: "جامعة الملك فهد للبترول والمعادن", en: "King Fahd University of Petroleum & Minerals" },
  "gw.grad": { ar: "خريج يمر خلف برج الجامعة ويطلع لابس زي التخرج", en: "A student walks behind the university tower and comes out in a graduation gown" },
  "gw.walk": { ar: "طالب يمشي نحو برج الجامعة", en: "A student walks toward the university tower" },
  "v.am": { ar: "ص", en: "AM" },
  "cal.gown": { ar: "استلام زي التخرج", en: "Gown pickup" },
  "cal.gownDesc": { ar: "جيب بطاقتك الجامعية.", en: "Bring your university ID." },
  "cal.gownStart": { ar: "بداية استلام زي التخرج", en: "Gown pickup opens" },
  "cal.rehearsal": { ar: "بروفة حفل التخرج", en: "Graduation rehearsal" },
  "cal.rehearsalDesc": { ar: "احضرها وخذ دعوة زيادة.", en: "Attend it to get an extra invitation." },
  "cal.gather": { ar: "التجمع في {place}", en: "Gather at {place}" },
  "cal.gatherDesc": { ar: "وبعدها ادخل من {gate}. لا تنسى الروب.", en: "Then enter through {gate}. Don't forget your gown." },
  "cal.ceremony": { ar: "حفل تخرج الدفعة {batch}", en: "Class {batch} graduation" },
  "cal.ceremonyDesc": { ar: "منطقة جلوسك: {zone}", en: "Your seating zone: {zone}" },
  "v.pm": { ar: "م", en: "PM" },

  // tickets
  "tk.handed": { ar: "وزّعت {n} من {total}", en: "{n} of {total} handed out" },
  "tk.via": { ar: "التذاكر عبر", en: "Tickets by" },
  "tk.demo": { ar: "تجريبي", en: "Demo" },
  "tk.error": { ar: "ما قدرنا نجيب التذاكر. جرّب بعدين.", en: "We couldn't load the tickets. Try later." },
  "tk.events": { ar: "فعاليات الجامعة على", en: "University events on" },
  "tk.guest": { ar: "ضيف {n}", en: "Guest {n}" },
  "tk.bonus": { ar: "دعوة البروفة", en: "Rehearsal invitation" },
  "tk.bonusLocked": { ar: "تنفتح بعد ما تحضر البروفة", en: "Unlocks after you attend the rehearsal" },
  "tk.fourth": { ar: "الدعوة الرابعة", en: "Fourth invitation" },
  "tk.fourthHint": { ar: "تشتريها من Vibook", en: "Buy it on Vibook" },
  "tk.guestName": { ar: "اسم الضيف", en: "Guest name" },
  "tk.guestPhone": { ar: "جوال الضيف", en: "Guest mobile" },
  "tk.issue": { ar: "أصدر", en: "Issue" },
  "tk.issuing": { ar: "نصدر تذكرة {name}…", en: "Issuing {name}'s ticket…" },
  "tk.whatsapp": { ar: "واتساب", en: "WhatsApp" },
  "tk.cancel": { ar: "إلغاء", en: "Cancel" },
  "tk.cancelAria": { ar: "إلغاء تذكرة {name}", en: "Cancel {name}'s ticket" },
  "tk.qrAlt": { ar: "رمز دخول {name}", en: "{name}'s entry code" },
  "tk.buy.title": { ar: "اشترِ من Vibook", en: "Buy on Vibook" },
  "tk.buy.event": { ar: "حفل تخرج الدفعة 57 · {date}", en: "Class 57 graduation · {date}" },
  "tk.buy.1": { ar: "تفتح صفحة الحفل في Vibook.", en: "Open the ceremony page on Vibook." },
  "tk.buy.2": { ar: "تدفع هناك بحسابك في Vibook.", en: "Pay there with your Vibook account." },
  "tk.buy.3": { ar: "توصل التذكرة لضيفك من Vibook برمز QR.", en: "Vibook sends your guest the ticket with a QR code." },
  "tk.buy.go": { ar: "كمّل في Vibook", en: "Continue on Vibook" },
  "tk.buy.noPay": { ar: "الدفع كله عند Vibook. ما ندخل أي بيانات دفع هنا.", en: "Payment happens on Vibook. Nothing is paid here." },
  "tk.buy.policy": { ar: "لكل خريج دعوتين، وثالثة بعد البروفة، ورابعة من Vibook.", en: "Every graduate gets two invitations, a third after the rehearsal, and a fourth from Vibook." },

  // wrap-up
  "w.aria": { ar: "ملخص رحلتك", en: "Your journey wrap-up" },
  "w.kicker": { ar: "ملخص رحلتك", en: "Your journey" },
  "w.title": { ar: "خلّصت رحلتك يا {name}", en: "You made it, {name}" },
  "w.stations": { ar: "المحطات اللي خلّصتها", en: "Stations done" },
  "w.zone": { ar: "منطقتك", en: "Your zone" },
  "w.march": { ar: "دورك في المسيرة", en: "Your march turn" },
  "w.teaser": { ar: "فيه شي ينتظرك في الصفحة الجاية.", en: "Something is waiting on the next page." },
  "w.continue": { ar: "كمّل", en: "Continue" },
  "w.back": { ar: "ارجع لرحلتي", en: "Back to my journey" },
  "w.hidden": { ar: "كانت مخفية لين الحين", en: "Kept hidden until now" },
  "w.msg1": { ar: "رسالة لك من أهلك", en: "A message from your family" },
  "w.msgN": { ar: "رسايل لك من أهلك", en: "Messages from your family" },
  "w.none.title": { ar: "مبروك يا {name}", en: "Congratulations, {name}" },
  "w.none.text": { ar: "ضيوفك يقدرون يكتبون لك من صفحة تذكرتهم، وتطلع رسايلهم هنا.", en: "Your guests can write to you from their ticket page, and their messages show up here." },
} satisfies Record<string, Record<Lang, string>>;

export type StringKey = keyof typeof STRINGS;

/* ---------- current language ---------- */

const KEY = "lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;
// The static HTML is Arabic. Until the first client render has hydrated, every
// lookup answers in Arabic too so the markup matches; then the saved choice applies.
let hydrated = false;

function stored(): Lang {
  if (current) return current;
  if (typeof window === "undefined") return "ar";
  current = load<Lang>(KEY, "ar") === "en" ? "en" : "ar";
  return current;
}

export function getLang(): Lang {
  return hydrated ? stored() : "ar";
}

export function setLang(l: Lang) {
  hydrated = true;
  current = l;
  save(KEY, l);
  applyDocumentLang(l);
  listeners.forEach((f) => f());
}

export function applyDocumentLang(l: Lang = getLang()) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = l;
  document.documentElement.dir = l === "en" ? "ltr" : "rtl";
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

/** Re-renders the caller when the language changes. */
export function useLang(): Lang {
  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    listeners.forEach((f) => f());
  }, []);
  return useSyncExternalStore(subscribe, getLang, () => "ar");
}

export const isEn = () => getLang() === "en";

/* ---------- lookup ---------- */

export function t(key: StringKey, vars?: Record<string, string | number>): string {
  let s: string = STRINGS[key][getLang()];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/* ---------- data wording (public/data/en.json) ---------- */

export interface EnglishData {
  values?: Record<string, string>;
  stations?: Record<string, Partial<Station>>;
  meta?: { note?: string; venue?: string };
}

let english: EnglishData = {};
export const setEnglishData = (d: EnglishData | undefined) => {
  english = d ?? {};
};

/** A value from the data files (gate, room, dress code…) in the current language; Arabic when there is no English. */
export function tr(value: string): string {
  if (getLang() !== "en" || !value) return value;
  return english.values?.[value] ?? value;
}

export const trList = (values: string[]) => values.map(tr);

/** A station with its English wording laid over (EN mode only); fields without English stay Arabic. */
export function localizeStation(s: Station): Station {
  if (getLang() !== "en") return s;
  const en = english.stations?.[s.id];
  return {
    ...s,
    phase: tr(s.phase),
    source: tr(s.source),
    location: tr(s.location),
    bring: trList(s.bring),
    ...(en ?? {}),
    next_deadline: s.next_deadline ? { ...s.next_deadline, ...(en?.next_deadline ?? { label: tr(s.next_deadline.label) }) } : null,
  };
}

export const metaText = (key: "note" | "venue", ar: string) => (getLang() === "en" ? english.meta?.[key] ?? ar : ar);
