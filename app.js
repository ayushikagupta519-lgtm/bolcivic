const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "bolcivic-complaints-v1";
let recognition = null;
let listeningFor = "complaint";
let complaints = loadComplaints();

function loadComplaints() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function saveComplaints() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
}
function currentLanguage() { return $("languageSelect").value; }
function isHindi() { return currentLanguage().startsWith("hi"); }

function say(message) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = currentLanguage();
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}
function setListening(active) {
  $("micButton").classList.toggle("listening", active);
  $("wave").classList.toggle("active", active);
  $("micStatus").textContent = active
    ? (isHindi() ? "सुन रहे हैं… अब बोलिए" : "Listening… speak now")
    : (isHindi() ? "बोलने के लिए टैप करें" : "Tap to speak");
  $("micIcon").textContent = active ? "■" : "🎙";
}
function setupRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;
  const engine = new SpeechRecognition();
  engine.continuous = false;
  engine.interimResults = true;
  engine.maxAlternatives = 1;
  engine.lang = currentLanguage();
  engine.onstart = () => setListening(true);
  engine.onresult = (event) => {
    let text = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      text += event.results[i][0].transcript;
    }
    if (listeningFor === "complaint") $("transcript").value = text;
    else $("trackingInput").value = text.replace(/\s/g, "").toUpperCase();
  };
  engine.onerror = (event) => {
    setListening(false);
    $("micStatus").textContent = event.error === "not-allowed"
      ? "Microphone permission blocked. Type your complaint below."
      : "Could not hear that. Please try again or type below.";
  };
  engine.onend = () => setListening(false);
  return engine;
}
function startListening(target = "complaint") {
  listeningFor = target;
  recognition = setupRecognition();
  if (!recognition) {
    $("micStatus").textContent = "Voice recognition is not supported here. Please type below.";
    return;
  }
  try { recognition.start(); }
  catch { $("micStatus").textContent = "Microphone is busy. Please try again."; }
}
function makeId() {
  return "BC-" + Math.floor(100000 + Math.random() * 900000);
}
function detectIssue(text) {
  const value = text.toLowerCase();
  if (/garbage|rubbish|waste|kachra|कचरा|कूड़ा/.test(value)) return "Garbage / कचरा";
  if (/light|streetlight|lamp|बत्ती|लाइट/.test(value)) return "Streetlight / स्ट्रीट लाइट";
  if (/water|leak|pipe|पानी|रिसाव/.test(value)) return "Water leakage / पानी का रिसाव";
  if (/pothole|road|gaddha|गड्ढा|सड़क/.test(value)) return "Pothole / सड़क का गड्ढा";
  return $("issueType").value;
}
function createComplaint() {
  const description = $("transcript").value.trim();
  const location = $("locationInput").value.trim();
  if (!description) {
    alert(isHindi() ? "कृपया पहले अपनी समस्या बताएं।" : "Please describe the issue first.");
    $("transcript").focus();
    return;
  }
  if (!location) {
    alert(isHindi() ? "कृपया कोई जगह या पहचान बताएं।" : "Please add a location or landmark.");
    $("locationInput").focus();
    return;
  }
  const complaint = {
    id: makeId(),
    description,
    location,
    issue: detectIssue(description),
    status: "Received",
    createdAt: new Date().toISOString()
  };
  complaints.unshift(complaint);
  saveComplaints();
  showResult(complaint);
}
function showResult(item) {
  $("ticketId").textContent = item.id;
  $("resultSummary").innerHTML = `<strong>Issue:</strong> ${escapeHTML(item.issue)}<br><strong>Location:</strong> ${escapeHTML(item.location)}<br><strong>Description:</strong> ${escapeHTML(item.description)}`;
  $("resultCard").classList.remove("hidden");
  $("resultCard").scrollIntoView({ behavior: "smooth", block: "center" });
  say(isHindi() ? `आपकी शिकायत दर्ज हो गई है। आपका नंबर ${item.id.split("").join(" ")} है।` : `Your complaint is recorded. Your reference number is ${item.id.split("").join(" ")}.`);
}
function escapeHTML(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}
function checkStatus() {
  const id = $("trackingInput").value.trim().toUpperCase();
  if (!id) {
    $("trackingResult").textContent = "Enter or speak your reference ID first.";
    $("trackingResult").classList.remove("hidden");
    return;
  }
  const item = complaints.find(entry => entry.id === id);
  const result = item
    ? `Status: ${item.status}. Issue: ${item.issue}. Location: ${item.location}. This is a locally stored demo record, not a live municipal update.`
    : "No matching complaint found in this browser. Check the ID or create a demo complaint first.";
  $("trackingResult").textContent = result;
  $("trackingResult").classList.remove("hidden");
  say(result);
}
function resetForm() {
  $("transcript").value = "";
  $("locationInput").value = "";
  $("resultCard").classList.add("hidden");
  $("transcript").focus();
}
function useLocation() {
  if (!navigator.geolocation) {
    $("locationStatus").textContent = "Location is not supported by this browser.";
    return;
  }
  $("locationStatus").textContent = "Requesting location permission…";
  navigator.geolocation.getCurrentPosition(
    position => {
      const { latitude, longitude } = position.coords;
      $("locationInput").value = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      $("locationStatus").textContent = "Location added. Add a landmark if helpful.";
    },
    () => { $("locationStatus").textContent = "Location unavailable. Please enter a landmark."; },
    { enableHighAccuracy: false, timeout: 8000 }
  );
}
function copyTicket() {
  const id = $("ticketId").textContent;
  if (navigator.clipboard) navigator.clipboard.writeText(id);
  $("copyButton").textContent = "Copied";
}
function updateLanguage() {
  const hindi = isHindi();
  $("headline").innerHTML = hindi ? "आपकी समस्या।<br><em>आपकी आवाज़।</em>" : "Your city issue.<br><em>Your voice.</em>";
  $("subhead").textContent = hindi
    ? "अपनी भाषा में नागरिक समस्या बताएं। न फॉर्म, न परेशानी।"
    : "Report a civic problem in the language you speak. No forms, no fuss.";
  $("stepTitle").textContent = hindi ? "बताइए क्या हुआ" : "Tell us what happened";
  $("stepHint").textContent = hindi ? "माइक दबाएं और स्वाभाविक रूप से बोलें" : "Tap the microphone and speak naturally";
  $("micHelp").textContent = hindi ? "उदाहरण: बस स्टॉप के पास सड़क में बड़ा गड्ढा है।" : "For example: “There is a big pothole near the bus stop.”";
  $("transcriptLabel").textContent = hindi ? "हमने यह सुना" : "WHAT WE HEARD";
  $("locationLabel").textContent = hindi ? "जगह या पहचान" : "LOCATION OR LANDMARK";
  $("trackTitle").textContent = hindi ? "पहले शिकायत की है?" : "Already reported something?";
  $("trackHint").textContent = hindi ? "रेफरेंस नंबर बोलकर अपडेट पूछें।" : "Ask for an update using your reference ID.";
}
$("micButton").addEventListener("click", () => startListening("complaint"));
$("submitButton").addEventListener("click", createComplaint);
$("trackButton").addEventListener("click", checkStatus);
$("trackSpeakButton").addEventListener("click", () => startListening("tracking"));
$("locateButton").addEventListener("click", useLocation);
$("clearButton").addEventListener("click", () => { $("transcript").value = ""; });
$("speakBackButton").addEventListener("click", () => say($("transcript").value || "Nothing to read yet."));
$("newButton").addEventListener("click", resetForm);
$("copyButton").addEventListener("click", copyTicket);
$("languageSelect").addEventListener("change", () => {
  updateLanguage();
  if (recognition) recognition.lang = currentLanguage();
});
updateLanguage();
