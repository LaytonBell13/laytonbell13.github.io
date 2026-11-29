/* GhostGrid consent: runs before the Google AdSense script.
   1) Tells Google "no consent yet" (Consent Mode), so no ad cookies are used until a visitor says yes.
   2) Restores a saved choice, or shows the banner. The choice is kept only in this browser. */
(function(){
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments)}
  window.gtag=window.gtag||gtag;
  var KEY="gg-consent";
  var DENIED={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"};
  var GRANTED={ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"denied"};
  var saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  gtag("consent","default",Object.assign({wait_for_update:500},saved==="yes"?GRANTED:DENIED));

  function save(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  function apply(v){gtag("consent","update",v==="yes"?GRANTED:DENIED)}
  window.ggConsentReset=function(){try{localStorage.removeItem(KEY)}catch(e){}apply("no");show()};

  function show(){
    var old=document.getElementById("gg-consent");if(old)old.remove();
    var b=document.createElement("div");b.id="gg-consent";b.setAttribute("role","dialog");b.setAttribute("aria-label","Cookie choices");
    var p=document.createElement("p");
    p.append("GhostGrid shows ads through Google AdSense. Ads can use cookies and similar technology. Allow them for personalized ads, or decline and Google will only use what is needed to show ads without tracking you. See our ");
    var a=document.createElement("a");a.href="privacy.html";a.textContent="privacy policy";p.append(a,".");
    var row=document.createElement("div");row.className="gg-consent-btns";
    function btn(t,v,cls){var x=document.createElement("button");x.type="button";x.className="gg-btn "+cls;x.textContent=t;x.onclick=function(){save(v);apply(v);b.remove()};return x}
    row.append(btn("Decline","no","ghost"),btn("Allow","yes",""));
    b.append(p,row);document.body.append(b);
  }
  function init(){if(saved!=="yes"&&saved!=="no")show();
    document.querySelectorAll("[data-consent-reset]").forEach(function(n){n.addEventListener("click",function(e){e.preventDefault();window.ggConsentReset()})})}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
