/* ═══════════════════════════════════════════════════════════
   HALDO AI OS — CHAT (v152.1) · Bugfix
   Lokaler Chat · Null-Safe · Mehrere Kontakte
   ═══════════════════════════════════════════════════════════ */
(function(){
  "use strict";
  if(!window.HalDo || !HalDo.Runtime) return;

  function _esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }

  function render(container, ctx){
    /* Safety: eigener Store-Fallback */
    var store = ctx && ctx.store ? ctx.store : (HalDo.Store ? HalDo.Store.scope("chat") : null);
    if(!store){
      container.innerHTML = '<div class="card"><h3>❌ Fehler</h3>'
        + '<div style="font-size:12px;color:#ff8080">Store nicht verfügbar</div>'
        + '</div>';
      return;
    }

    var tab = store.get("tab", "chat");

    function injectWorkspaceStyles(){
      if(document.getElementById("haldo-chat-three-zone-style")) return;
      var style=document.createElement("style");
      style.id="haldo-chat-three-zone-style";
      style.textContent=".hd-chat-workspace{display:grid;grid-template-columns:190px minmax(0,1fr) 220px;gap:0;width:100%;height:100%;min-height:420px;max-height:100%;overflow:hidden;border:1px solid rgba(135,170,215,.18);border-radius:16px;background:linear-gradient(145deg,rgba(8,16,34,.97),rgba(4,9,20,.96));color:var(--text);font:13px/1.5 system-ui,sans-serif}\n.hd-chat-workspace *{box-sizing:border-box}\n.hd-chat-nav{grid-column:1;min-width:0;min-height:0;overflow:auto;padding:14px 11px;border-right:1px solid rgba(150,180,220,.16);background:linear-gradient(180deg,rgba(16,30,57,.8),rgba(7,14,29,.72))}\n.hd-chat-brand{display:flex;align-items:center;gap:9px;padding:5px 7px 15px;margin-bottom:12px;border-bottom:1px solid rgba(255,255,255,.09)}\n.hd-chat-brand-mark{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:11px;background:linear-gradient(145deg,rgba(255,215,120,.2),rgba(70,170,220,.15));border:1px solid rgba(226,193,111,.42);font-size:19px}\n.hd-chat-brand strong{display:block;font-size:13px;letter-spacing:.3px}\n.hd-chat-brand small{display:block;color:var(--text-mute);font-size:10px}\n.hd-chat-nav-label{margin:13px 7px 7px;color:var(--text-mute);font-size:9px;font-weight:900;letter-spacing:1.35px;text-transform:uppercase}\n.hd-chat-nav-item{display:flex;align-items:center;gap:10px;width:100%;min-height:43px;margin:0 0 6px;padding:9px 10px;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--text-dim);text-align:left;font:700 12px system-ui,sans-serif;cursor:pointer;transition:background .16s ease,border-color .16s ease,transform .16s ease}\n.hd-chat-nav-item:hover{background:rgba(95,150,210,.12);border-color:rgba(150,190,235,.16);transform:translateX(1px)}\n.hd-chat-nav-item[aria-current=page]{background:linear-gradient(110deg,rgba(61,163,205,.2),rgba(116,91,178,.16));border-color:rgba(117,192,226,.36);color:#eaf7ff;box-shadow:inset 3px 0 rgba(150,220,245,.9)}\n.hd-chat-nav-icon{display:grid;place-items:center;width:26px;height:26px;flex:0 0 26px;border-radius:8px;background:rgba(255,255,255,.055);font-size:15px}\n.hd-chat-main{grid-column:2;min-width:0;min-height:0;overflow:auto;padding:14px;background:radial-gradient(ellipse at 50% 0%,rgba(54,104,161,.12),transparent 55%)}\n.hd-chat-main>.card:first-child{display:flex;flex-direction:column;min-height:265px;height:calc(100% - 86px);margin-bottom:10px}\n.hd-chat-main #chatBox{flex:1;min-height:180px;max-height:none!important;overflow-y:auto;overscroll-behavior:contain}\n.hd-chat-main>.card:first-child>div:last-child{flex:0 0 auto}\n.hd-chat-context{grid-column:3;min-width:0;min-height:0;overflow:auto;padding:15px 13px;border-left:1px solid rgba(150,180,220,.16);background:rgba(7,14,29,.7)}\n.hd-chat-context-title{margin:2px 0 12px;color:#b8d7eb;font-size:9px;font-weight:900;letter-spacing:1.3px;text-transform:uppercase}\n.hd-chat-context-card{padding:12px;margin:0 0 10px;border:1px solid rgba(135,175,220,.16);border-radius:12px;background:linear-gradient(145deg,rgba(40,70,105,.22),rgba(19,27,48,.48))}\n.hd-chat-context-card strong{display:block;margin:4px 0;color:#f0f7ff;font-size:13px;overflow-wrap:anywhere}\n.hd-chat-context-card small{display:block;color:var(--text-mute);font-size:10px;line-height:1.55}\n.hd-chat-context-kicker{color:#92b8d3;font-size:9px;font-weight:800;letter-spacing:.65px;text-transform:uppercase}\n.hd-chat-context-status{display:flex;align-items:center;gap:7px;margin-top:8px;color:#c5d6e5;font-size:10px}\n.hd-chat-context-dot{width:7px;height:7px;border-radius:50%;background:#e5b75d;box-shadow:0 0 9px rgba(229,183,93,.4)}\n.hd-chat-context-note{padding:11px;border:1px solid rgba(229,183,93,.2);border-radius:11px;background:rgba(229,183,93,.06);color:#d7cba9;font-size:10px;line-height:1.55}\n.hd-chat-workspace button:focus-visible,.hd-chat-workspace input:focus-visible{outline:2px solid #8ad7f3;outline-offset:2px}\n@media(max-width:760px){.hd-chat-workspace{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(300px,1fr) auto;height:auto;min-height:0;max-height:100%;overflow:auto}.hd-chat-nav{grid-column:1;grid-row:1;display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:8px;border-right:0;border-bottom:1px solid rgba(150,180,220,.16)}.hd-chat-brand{width:100%;padding:2px 4px 8px;margin:0 0 4px}.hd-chat-nav-label{display:none}.hd-chat-nav-item{width:auto;min-height:38px;flex:1 1 28%;justify-content:center;margin:0;padding:7px 8px}.hd-chat-nav-item[aria-current=page]{box-shadow:inset 0 -2px rgba(150,220,245,.9)}.hd-chat-main{grid-column:1;grid-row:2;min-height:300px;padding:9px}.hd-chat-main>.card:first-child{height:auto;min-height:300px}.hd-chat-main #chatBox{min-height:170px}.hd-chat-context{grid-column:1;grid-row:3;max-height:180px;border-left:0;border-top:1px solid rgba(150,180,220,.16);padding:10px 12px}.hd-chat-context-title{margin-bottom:7px}.hd-chat-context-card{padding:9px;margin-bottom:7px}}\n@media(prefers-reduced-motion:reduce){.hd-chat-nav-item{transition:none!important}.hd-chat-nav-item:hover{transform:none}}";
      document.head.appendChild(style);
    }
    function build(){
      var body = "";

      /* ═══ CHAT ═══ */
      if(tab === "chat"){
        var messages = store.get("messages", [
          { from: "system", text: "Willkommen im Chat! 🦚 Schreibe eine Nachricht.", time: now() }
        ]);
        var contact = store.get("contact", "Mein Chat");

        body = '<div class="card" style="padding:0;overflow:hidden">'
          + '<div style="padding:12px;background:rgba(0,229,255,.08);border-bottom:1px solid var(--border-soft)">'
          + '<div style="font-size:13px;font-weight:900;color:var(--p1)">💬 ' + _esc(contact) + '</div>'
          + '<div style="font-size:10px;color:var(--text-mute)">' + messages.length + ' Nachrichten · lokal gespeichert</div>'
          + '</div>'
          + '<div id="chatBox" style="padding:14px;max-height:calc(100vh - 350px);overflow-y:auto">';

        messages.forEach(function(m){
          var isMe = m.from === "me";
          var isSys = m.from === "system";
          if(isSys){
            body += '<div style="text-align:center;margin:10px 0">'
              + '<div style="display:inline-block;padding:6px 12px;background:rgba(255,255,255,.05);border-radius:20px;font-size:10.5px;color:var(--text-mute);font-style:italic">'
              + _esc(m.text)
              + '</div></div>';
          } else {
            body += '<div style="margin-bottom:10px;display:flex;justify-content:' + (isMe ? "flex-end" : "flex-start") + '">'
              + '<div style="max-width:80%;padding:10px 14px;background:' + (isMe ? "linear-gradient(135deg,var(--p1),var(--p3))" : "rgba(0,0,0,.3)") + ';color:' + (isMe ? "#000" : "var(--text)") + ';border-radius:14px;font-size:13px;line-height:1.5;word-break:break-word">'
              + _esc(m.text)
              + '<div style="font-size:9px;opacity:.6;margin-top:4px;text-align:right">' + _esc(m.time || "") + '</div>'
              + '</div></div>';
          }
        });

        body += '</div>'
          + '<div style="padding:10px;border-top:1px solid var(--border-soft)">'
          + '<div style="display:flex;gap:6px">'
          + '<input type="text" id="chatInp" placeholder="Nachricht..." autocomplete="off" style="flex:1;padding:10px;background:rgba(0,0,0,.3);border:var(--border-soft);border-radius:10px;color:inherit;font-size:13px">'
          + '<button class="btn" id="chatSend" style="padding:0 14px">➤</button>'
          + '</div></div>'
          + '</div>';

        /* Auto-Reply Hinweis */
        body += '<div class="card" style="background:rgba(251,191,36,.08);border-left:3px solid #fbbf24">'
          + '<div style="font-size:11px;color:var(--text-dim);line-height:1.5">'
          + '💡 <b>Hinweis:</b> Chat ist <b>lokal</b>. Für echten Chat mit anderen: Server nötig.'
          + '</div></div>';
      }

      /* ═══ KONTAKTE ═══ */
      else if(tab === "kontakte"){
        var contacts = store.get("contacts", ["Mein Chat", "Gruppe 1", "Gruppe 2"]);
        body = '<div class="card"><h3>👥 Chats (' + contacts.length + ')</h3>'
          + '<div style="display:flex;gap:6px;margin-bottom:10px">'
          + '<input type="text" id="newContact" placeholder="Neuer Chat..." style="flex:1;padding:10px;background:rgba(0,0,0,.3);border:var(--border-soft);border-radius:10px;color:inherit;font-size:13px">'
          + '<button class="btn" id="addContact">+</button>'
          + '</div>';
        contacts.forEach(function(c, i){
          var isActive = c === store.get("contact", "");
          body += '<div style="padding:10px;background:' + (isActive ? "rgba(0,229,255,.1)" : "rgba(0,0,0,.2)") + ';border-radius:8px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;border-left:3px solid ' + (isActive ? "var(--p1)" : "var(--text-mute)") + '">'
            + '<button data-chatselect="' + _esc(c) + '" style="background:transparent;border:none;color:inherit;cursor:pointer;font-family:inherit;font-size:13px;font-weight:800;text-align:left;flex:1">💬 ' + _esc(c) + (isActive ? " ✓" : "") + '</button>'
            + '<button data-chatdel="' + i + '" style="background:transparent;border:none;color:#ff8080;cursor:pointer">✕</button>'
            + '</div>';
        });
        body += '</div>';
      }

      /* ═══ EINSTELLUNGEN ═══ */
      else if(tab === "settings"){
        var voiceOn = HalDo.Store.get("voiceEnabled", true);
        var autoScroll = store.get("autoScroll", true);
        var messages2 = store.get("messages", []);

        body = '<div class="card"><h3>⚙️ Einstellungen</h3>'
          + toggleRow("voiceEnabledGlobal", "🔊 Sprachausgabe global", voiceOn)
          + toggleRow("autoScroll", "⬇️ Auto-Scroll", autoScroll)
          + '<div style="padding:12px;background:rgba(0,0,0,.2);border-radius:10px;margin-top:8px">'
          + '<div style="font-size:11px;color:var(--text-mute);font-weight:700">💬 NACHRICHTEN</div>'
          + '<div style="font-size:20px;font-weight:900;color:var(--p1)">' + messages2.length + '</div>'
          + '</div>'
          + '<button class="btn danger full" id="chatClear" style="margin-top:10px">🗑️ Chat leeren</button>'
          + '</div>';
      }

      injectWorkspaceStyles();
      var contextMessages=store.get("messages",[]);
      var contextContacts=store.get("contacts",["Mein Chat","Gruppe 1","Gruppe 2"]);
      var activeContact=store.get("contact","Mein Chat");
      var contextHtml='<div class="hd-chat-context-title">Gesprächskontext</div>';
      if(tab==="chat"){
        contextHtml+='<div class="hd-chat-context-card"><span class="hd-chat-context-kicker">Aktiver Chat</span><strong>'+_esc(activeContact)+'</strong><small>'+contextMessages.length+' Nachrichten in diesem lokalen Verlauf.</small></div>'
          +'<div class="hd-chat-context-card"><span class="hd-chat-context-kicker">Speicher</span><strong>Auf diesem Gerät</strong><small>Deine bisherigen Nachrichten bleiben im vorhandenen HalDo-Chat-Speicher.</small></div>'
          +'<div class="hd-chat-context-status"><span class="hd-chat-context-dot"></span> Lokaler Chat · kein Server verbunden</div>';
      }else if(tab==="kontakte"){
        contextHtml+='<div class="hd-chat-context-card"><span class="hd-chat-context-kicker">Kontakte</span><strong>'+contextContacts.length+' Unterhaltungen</strong><small>Wähle einen Kontakt im Arbeitsbereich aus, um seinen lokalen Verlauf zu öffnen.</small></div>'
          +'<div class="hd-chat-context-note">Kontakte und Nachrichten werden weiterhin lokal gespeichert. Das ist kein Echtzeit-Chatdienst mit anderen Geräten.</div>';
      }else{
        contextHtml+='<div class="hd-chat-context-card"><span class="hd-chat-context-kicker">Einstellungen</span><strong>Chat-Steuerung</strong><small>Sprachausgabe, automatisches Scrollen und Verlauf bleiben über die vorhandenen Einstellungen steuerbar.</small></div>'
          +'<div class="hd-chat-context-card"><span class="hd-chat-context-kicker">Verlauf</span><strong>'+contextMessages.length+' Nachrichten</strong><small>Der Verlauf wird erst gelöscht, wenn du die Löschaktion ausdrücklich bestätigst.</small></div>';
      }
      container.innerHTML =
        '<div class="hd-chat-workspace" data-chat-workspace data-active-tab="'+_esc(tab)+'">'
        + '<nav class="hd-chat-nav" data-chat-area="navigation" aria-label="Chat-Navigation">'
        + '<div class="hd-chat-brand"><span class="hd-chat-brand-mark">🦚</span><span><strong>HalDo Chat</strong><small>Kommunikation</small></span></div>'
        + '<div class="hd-chat-nav-label">Arbeitsbereiche</div>'
        + '<button type="button" class="hd-chat-nav-item" data-cht="chat" aria-current="'+(tab==="chat"?"page":"false")+'"><span class="hd-chat-nav-icon">💬</span><span>Unterhaltung</span></button>'
        + '<button type="button" class="hd-chat-nav-item" data-cht="kontakte" aria-current="'+(tab==="kontakte"?"page":"false")+'"><span class="hd-chat-nav-icon">👥</span><span>Kontakte</span></button>'
        + '<button type="button" class="hd-chat-nav-item" data-cht="settings" aria-current="'+(tab==="settings"?"page":"false")+'"><span class="hd-chat-nav-icon">⚙️</span><span>Einstellungen</span></button>'
        + '</nav>'
        + '<section class="hd-chat-main" data-chat-area="work" aria-label="Chat-Arbeitsbereich">' + body + '</section>'
        + '<aside class="hd-chat-context" data-chat-area="context" aria-label="Kontext und Status">' + contextHtml + '</aside>'
        + '</div>';

      container.querySelectorAll("[data-cht]").forEach(function(b){
        b.addEventListener("click", function(){
          tab = b.dataset.cht;
          store.set("tab", tab);
          build();
        });
      });

      /* Chat-Events */
      if(tab === "chat"){
        var box = container.querySelector("#chatBox");
        if(box && store.get("autoScroll", true)) box.scrollTop = box.scrollHeight;

        var send = function(){
          var inp = container.querySelector("#chatInp");
          var txt = inp.value.trim();
          if(!txt) return;
          messages.push({ from: "me", text: txt, time: now() });
          store.set("messages", messages);
          inp.value = "";
          build();
        };

        var sendBtn = container.querySelector("#chatSend");
        if(sendBtn) sendBtn.addEventListener("click", send);

        var inp = container.querySelector("#chatInp");
        if(inp){
          inp.addEventListener("keydown", function(e){
            if(e.key === "Enter" && !e.shiftKey){
              e.preventDefault();
              send();
            }
          });
          inp.focus();
        }
      }

      /* Kontakte-Events */
      if(tab === "kontakte"){
        var addC = container.querySelector("#addContact");
        if(addC) addC.addEventListener("click", function(){
          var inp = container.querySelector("#newContact");
          var v = inp.value.trim();
          if(!v) return;
          var c = store.get("contacts", []);
          if(c.indexOf(v) === -1) c.push(v);
          store.set("contacts", c);
          build();
        });
        container.querySelectorAll("[data-chatselect]").forEach(function(el){
          el.addEventListener("click", function(){
            store.set("contact", el.dataset.chatselect);
            tab = "chat"; store.set("tab", tab);
            build();
          });
        });
        container.querySelectorAll("[data-chatdel]").forEach(function(el){
          el.addEventListener("click", function(){
            var c = store.get("contacts", []);
            c.splice(parseInt(el.dataset.chatdel), 1);
            store.set("contacts", c);
            build();
          });
        });
      }

      /* Settings-Events */
      if(tab === "settings"){
        var voiceToggle = container.querySelector('[data-toggle="voiceEnabledGlobal"]');
        if(voiceToggle) voiceToggle.addEventListener("click", function(){
          HalDo.Store.set("voiceEnabled", !HalDo.Store.get("voiceEnabled", true));
          build();
        });

        var asToggle = container.querySelector('[data-toggle="autoScroll"]');
        if(asToggle) asToggle.addEventListener("click", function(){
          store.set("autoScroll", !store.get("autoScroll", true));
          build();
        });

        var clr = container.querySelector("#chatClear");
        if(clr) clr.addEventListener("click", function(){
          if(!confirm("Chat leeren?")) return;
          store.set("messages", [{ from: "system", text: "Chat geleert 🦚", time: now() }]);
          build();
        });
      }
    }

    function toggleRow(key, label, on){
      return '<div style="padding:12px;background:rgba(0,0,0,.2);border-radius:10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">'
        + '<div style="font-size:12.5px;font-weight:800">' + _esc(label) + '</div>'
        + '<button data-toggle="' + key + '" style="padding:6px 14px;border:none;border-radius:8px;font-weight:900;cursor:pointer;font-size:11px;background:' + (on ? "linear-gradient(135deg,#4ade80,#00e5ff)" : "rgba(0,0,0,.4)") + ';color:' + (on ? "#000" : "var(--text-dim)") + '">' + (on ? "AN" : "AUS") + '</button>'
        + '</div>';
    }

    function now(){
      return new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    }

    build();
  }

  HalDoApp("chat", { name: "Chat", icon: "💬", render: render, category: "kommunikation" });
  console.log("🦚 chat.js v152.1 geladen (bugfix)");
})();
