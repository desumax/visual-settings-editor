"use strict";
// What differs between the web preview and the app (ES modules plan, Phase 1). Always defined, so no
// script has to ask whether a name exists.
// INAPP: running inside YouTube with the visual editor patch (window.MorpheApp). app-pre.js sets it when
// it loads, as it always did: the App view build defines its MorpheApp stand-in only just before
// app-pre.js, so scripts loaded earlier still see the web preview (DEV_WEB in list.js, the Tour button).
// ext: slots the in-app layer fills (app-pre.js); null on the web.
let INAPP = false;
function setInApp(v) { INAPP = v; }
const ext = { adaptCatalogue: null };
