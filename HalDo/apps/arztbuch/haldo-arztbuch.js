/* HalDo Arztbuch Pro Max Professional — extracted canonical v154.3.0 module.
   Data schema and encrypted-vault key are intentionally preserved for backwards compatibility.
*/
(function(){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  if(!H.Win||!H.Store){
    console.error('[HalDo Arztbuch] HalDo Window/Store APIs are unavailable; module not registered.');
    return;
  }
  var esc=function(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(ch){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  };
  var uid=function(prefix){
    return (prefix||'hdp154')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  };
  var notify=function(message,type){
    try{H.Toast.show(String(message),2600,type==='success'?'success':type==='error'?'error':'notify');}
    catch(_){console.info('[HalDo]',message);}
  };
  var storeGet=function(key,fallback){
    try{var value=H.Store.get(key,fallback);return value==null?fallback:value;}
    catch(_){return fallback;}
  };
  var storeSet=function(key,value){
    try{
      var expected=JSON.stringify(value);
      if(typeof expected!=='string')throw new Error('Daten können nicht serialisiert werden.');
      H.Store.set(key,value);
      var stored=H.Store.get(key,null);
      if(JSON.stringify(stored)!==expected)throw new Error('Speicherbestätigung fehlgeschlagen. Prüfe freien Browser-Speicher.');
      return true;
    }catch(error){
      notify('Speichern nicht möglich: '+(error&&error.message||error),'error');
      return false;
    }
  };
  var speak=function(text){
    if(H.AppVoice&&typeof H.AppVoice.speak==='function')H.AppVoice.speak(String(text||''));
    else if(H.Chat&&typeof H.Chat.speak==='function')H.Chat.speak(String(text||''));
    else notify('Sprachausgabe ist in diesem Browser nicht verfügbar.','error');
  };

  H.Arztbuch = (function(){
    var KEY='v154_arztbuch_encrypted_vault';
    var ITERATIONS=210000;
    var MAX_DOCUMENT_BYTES=1024*1024;
    var MAX_DOCUMENT_TOTAL_BYTES=3*1024*1024;
    // V1-Arztbuchdaten hatten keine feste Datensatzgrenze. Diese großzügigen
    // Byte-Grenzen schützen den Import, ohne ältere, gültige Tresore wegen
    // der später eingeführten 100/500-Datensatzgrenzen auszusperren.
    var MAX_VAULT_CIPHER_BYTES=8*1024*1024;
    var MAX_VAULT_PLAIN_BYTES=MAX_VAULT_CIPHER_BYTES-16;
    var MAX_VAULT_FILE_BYTES=12*1024*1024;
    var encoder=new TextEncoder(),decoder=new TextDecoder();
    var vault=null,sessionKey=null,data=null,unlocked=false,currentRoot=null,currentWindowId=null,tab='overview',unlockGeneration=0,importGeneration=0,editingId=null;
    var DATA_CATEGORIES=['appointments','medications','allergies','labs','vitals','care','notes','patients','cases','documents','referrals','consents','vaccinations'];
    var RECORD_FIELD_LIMITS={id:80,title:120,createdAt:40,date:10,doctor:120,dose:120,schedule:160,start:10,end:10,reaction:180,severity:20,result:80,unit:40,reference:100,source:120,performedBy:120,goal:240,status:80,outcome:1000,details:3000,birthDate:10,patientId:80,caseId:80,patientNumber:80,phone:60,email:160,address:240,insurance:160,facility:160,responsible:120,caseType:80,documentType:80,documentFileName:180,documentMimeType:40,documentSize:20,fileData:4194304,issuer:160,recipient:160,recipientAddress:240,reason:500,referralCode:80,expiresAt:10,priority:20,scope:300,consentType:80,grantDate:10,grantedBy:120,revocationReason:1000,validUntil:10,revokedAt:10,lotNumber:80,nextDue:10};
    function emptyData(){return {appointments:[],medications:[],allergies:[],labs:[],vitals:[],care:[],notes:[],patients:[],cases:[],documents:[],referrals:[],consents:[],vaccinations:[]};}
    function toB64(bytes){
      var binary='',chunk=0x8000;
      for(var i=0;i<bytes.length;i+=chunk) binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+chunk,bytes.length)));
      return btoa(binary);
    }
    function fromB64(value,maxBytes){
      if(typeof value!=='string'||!value||value.length>4*Math.ceil(maxBytes/3)||value.length%4!==0||
        !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)){
        throw new Error('Tresor enthält ungültige oder zu große Binärdaten.');
      }
      var binary=atob(value);
      if(binary.length>maxBytes)throw new Error('Tresor überschreitet die erlaubte Speichergröße.');
      var bytes=new Uint8Array(binary.length);
      for(var i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
      return bytes;
    }
    function validateVault(stored){
      if(!stored||typeof stored!=='object'||Array.isArray(stored)||stored.v!==1||
        stored.algorithm!=='AES-GCM-256'||stored.kdf!=='PBKDF2-SHA-256'||
        stored.iterations!==ITERATIONS||typeof stored.salt!=='string'||
        typeof stored.iv!=='string'||typeof stored.cipher!=='string'){
        throw new Error('Das gespeicherte Tresorformat ist ungültig.');
      }
      var salt=fromB64(stored.salt,16);
      var iv=fromB64(stored.iv,12);
      var cipher=fromB64(stored.cipher,MAX_VAULT_CIPHER_BYTES);
      if(salt.length!==16||iv.length!==12||cipher.length<16){
        throw new Error('Das gespeicherte Tresorformat ist unvollständig.');
      }
      return {salt:salt,iv:iv,cipher:cipher};
    }
    function supportsCrypto(){return !!(window.isSecureContext && window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder);}
    function deriveKey(passphrase,salt){
      return window.crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']).then(function(baseKey){
        return window.crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:ITERATIONS,hash:'SHA-256'},baseKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      });
    }
    function verifyVaultPayload(stored,passphrase){
      var decoded=validateVault(stored);
      if(typeof passphrase!=='string'||passphrase.length<8)return Promise.reject(new Error('Die Passphrase muss mindestens 8 Zeichen haben.'));
      return deriveKey(passphrase,decoded.salt).then(function(key){
        return window.crypto.subtle.decrypt({name:'AES-GCM',iv:decoded.iv},key,decoded.cipher);
      }).then(function(plain){
        var parsed=JSON.parse(decoder.decode(plain));
        if(!validData(parsed))throw new Error('Die entschlüsselten Einträge haben ein ungültiges Format oder überschreiten die erlaubten Grenzen.');
        return true;
      });
    }
    function encryptAndSave(){
      if(!sessionKey||!vault||!data)return Promise.reject(new Error('Tresor ist gesperrt.'));
      var payload;
      try{
        if(!validData(data))throw new Error('Die Gesundheitsdatenstruktur ist ungültig.');
        payload=encoder.encode(JSON.stringify(data));
      }catch(error){return Promise.reject(error);}
      if(payload.byteLength>MAX_VAULT_PLAIN_BYTES)return Promise.reject(new Error('Der Tresor ist zu groß. Bitte exportiere eine Sicherung und entferne große oder alte Einträge.'));
      var iv=window.crypto.getRandomValues(new Uint8Array(12));
      return window.crypto.subtle.encrypt({name:'AES-GCM',iv:iv},sessionKey,payload).then(function(cipher){
        if(cipher.byteLength>MAX_VAULT_CIPHER_BYTES)throw new Error('Der verschlüsselte Tresor überschreitet die erlaubte Größe.');
        var nextVault={v:1,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:ITERATIONS,salt:vault.salt,iv:toB64(iv),cipher:toB64(new Uint8Array(cipher)),updatedAt:new Date().toISOString()};
        if(!storeSet(KEY,nextVault))throw new Error('Verschlüsselte Daten konnten nicht gespeichert werden. Der vorherige Tresor bleibt erhalten.');
        vault=nextVault;
        return true;
      });
    }
    function validData(value){
      if(!value||typeof value!=='object'||Array.isArray(value))return false;
      DATA_CATEGORIES.forEach(function(key){if(!Object.prototype.hasOwnProperty.call(value,key))value[key]=[];});
      for(var c=0;c<DATA_CATEGORIES.length;c++){
        var category=DATA_CATEGORIES[c],records=value[category];
        if(!Array.isArray(records))return false;
        var ids=Object.create(null);
        for(var i=0;i<records.length;i++){
          var item=records[i];
          if(!item||typeof item!=='object'||Array.isArray(item))return false;
          var fields=Object.keys(item);
          for(var f=0;f<fields.length;f++){
            var field=fields[f];
            if(!Object.prototype.hasOwnProperty.call(RECORD_FIELD_LIMITS,field))return false;
            if(typeof item[field]!=='string'||item[field].length>RECORD_FIELD_LIMITS[field])return false;
          }
          if(typeof item.id!=='string'||!item.id.trim()||typeof item.title!=='string'||!item.title.trim()||
            typeof item.createdAt!=='string'||!item.createdAt.trim()||item.createdAt.length>40)return false;
          if(ids[item.id])return false;
          ids[item.id]=true;
          for(var d=0;d<9;d++){
            var dateKey=['date','start','end','birthDate','validUntil','revokedAt','nextDue','grantDate','expiresAt'][d];
            if(item[dateKey]&&!/^\d{4}-\d{2}-\d{2}$/.test(item[dateKey]))return false;
          }
        }
      }
      var patientIds=Object.create(null),patientNumbers=Object.create(null);
      value.patients.forEach(function(patient){
        patientIds[patient.id]=true;
        var number=String(patient.patientNumber||'').trim().toLowerCase();
        if(number){if(patientNumbers[number])patientNumbers[number]=false;else patientNumbers[number]=patient.id;}
      });
      for(var p=0;p<value.patients.length;p++){
        var patientNumber=String(value.patients[p].patientNumber||'').trim().toLowerCase();
        if(patientNumber&&patientNumbers[patientNumber]!==value.patients[p].id)return false;
      }
      for(var k=0;k<value.cases.length;k++){
        var caseRecord=value.cases[k];
        if(typeof caseRecord.patientId!=='string'||!patientIds[caseRecord.patientId])return false;
        if(caseRecord.start&&caseRecord.end&&caseRecord.end<caseRecord.start)return false;
      }
      for(var r=0;r<value.referrals.length;r++){
        var referral=value.referrals[r];
        if(typeof referral.patientId!=='string'||!patientIds[referral.patientId])return false;
        if(referral.caseId){var referralCase=value.cases.find(function(item){return item.id===referral.caseId;});if(!referralCase||referralCase.patientId!==referral.patientId)return false;}
      }
      var optionalLinkedCategories=['documents','consents','vaccinations'];
      for(var ol=0;ol<optionalLinkedCategories.length;ol++){
        var linkedRecords=value[optionalLinkedCategories[ol]];
        for(var lr=0;lr<linkedRecords.length;lr++){
          var linked=linkedRecords[lr];
          if(linked.patientId&&!patientIds[linked.patientId])return false;
          if(linked.caseId){
            var linkedCase=value.cases.find(function(item){return item.id===linked.caseId;});
            if(!linkedCase||linkedCase.patientId!==linked.patientId)return false;
          }
        }
      }
      var documentBytesTotal=0;
      var allowedDocumentMime={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',txt:'text/plain',csv:'text/csv'};
      for(var docIndex=0;docIndex<value.documents.length;docIndex++){
        var doc=value.documents[docIndex];
        var hasFile=!!(doc.fileData||doc.documentFileName||doc.documentMimeType||doc.documentSize);
        if(!hasFile)continue; // Backward-compatible metadata-only document.
        var docSize=Number(doc.documentSize);
        var docExtension=String(doc.documentFileName||'').toLowerCase().split('.').pop();
        if(typeof doc.fileData!=='string'||!doc.fileData||!doc.documentFileName||
          !doc.documentMimeType||!Number.isInteger(docSize)||docSize<1||docSize>MAX_DOCUMENT_BYTES||
          doc.documentFileName.length>180||allowedDocumentMime[docExtension]!==doc.documentMimeType)return false;
        try{
          var decodedDocument=fromB64(doc.fileData,MAX_DOCUMENT_BYTES);
          if(decodedDocument.length!==docSize)return false;
        }catch(_){return false;}
        documentBytesTotal+=docSize;
        if(documentBytesTotal>MAX_DOCUMENT_TOTAL_BYTES)return false;
      }
      // Older v154 consent records may not yet contain grant/revocation metadata.
      // Keep those records readable; new grant/revoke actions enforce the fields at write time.
      for(var referralIndex=0;referralIndex<value.referrals.length;referralIndex++){
        var referral=value.referrals[referralIndex];
        if(referral.priority&&['Normal','Dringend'].indexOf(referral.priority)<0)return false;
      }
      for(var c=0;c<value.consents.length;c++){
        var consent=value.consents[c];
        if(consent.date&&consent.validUntil&&consent.validUntil<consent.date)return false;
        if(consent.date&&consent.revokedAt&&consent.revokedAt<consent.date)return false;
      }
      try{return encoder.encode(JSON.stringify(value)).byteLength<=MAX_VAULT_PLAIN_BYTES;}
      catch(_){return false;}
    }
    function lock(){
      unlockGeneration++;
      unlocked=false;sessionKey=null;data=null;vault=null;editingId=null;
      if(currentRoot&&currentRoot.isConnected)renderLock(currentRoot);
    }
    function dateText(value){
      if(!value)return 'ohne Datum';
      var d=new Date(value+'T00:00:00');
      return isNaN(d.getTime())?String(value):d.toLocaleDateString('de-DE');
    }
    function documentMimeFromFile(file){
      var extension=String(file&&file.name||'').toLowerCase().split('.').pop();
      var map={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',txt:'text/plain',csv:'text/csv'};
      var mime=map[extension]||'';
      if(!mime||!file)return '';
      if(file.type&&file.type!=='application/octet-stream'&&file.type!==mime&&
        !(extension==='csv'&&file.type==='application/vnd.ms-excel'))return '';
      return mime;
    }
    function validateDocumentBytes(bytes,mime){
      if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_DOCUMENT_BYTES)return false;
      if(mime==='application/pdf')return bytes.length>=5&&bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45;
      if(mime==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every(function(value,index){return bytes[index]===value;});
      if(mime==='image/jpeg')return bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
      if(mime==='text/plain'||mime==='text/csv'){
        try{
          var text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
          return text.indexOf('\u0000')<0;
        }catch(_){return false;}
      }
      return false;
    }
    function persistRecord(type,record,index,previous,root,successMessage){
      if(index>=0)data[type][index]=record;
      else data[type].unshift(record);
      return encryptAndSave().then(function(){
        editingId=null;
        if(root&&root.isConnected)renderUnlocked(root);
        notify(successMessage||'Eintrag verschlüsselt gespeichert.','success');
        return true;
      }).catch(function(error){
        if(index>=0)data[type][index]=previous;
        else data[type]=data[type].filter(function(item){return item.id!==record.id;});
        editingId=null;
        if(root&&root.isConnected)renderUnlocked(root);
        notify('Speichern fehlgeschlagen: '+(error.message||error)+' Der vorherige Tresor bleibt erhalten.','error');
        return false;
      });
    }
    function downloadMedicalDocument(item){
      if(!item||!item.fileData)return;
      try{
        var bytes=fromB64(item.fileData,MAX_DOCUMENT_BYTES);
        if(bytes.length!==Number(item.documentSize)||!validateDocumentBytes(bytes,item.documentMimeType))throw new Error('Dateiinhalt oder Dateigröße stimmt nicht mit den gespeicherten Angaben überein.');
        var blob=new Blob([bytes],{type:item.documentMimeType||'application/octet-stream'});
        var url=URL.createObjectURL(blob),a=document.createElement('a');
        a.href=url;a.download=item.documentFileName||'haldo-patientendokument';a.rel='noopener';
        document.body.appendChild(a);a.click();a.remove();
        window.setTimeout(function(){URL.revokeObjectURL(url);},15000);
        notify('Datei aus dem entsperrten, verschlüsselten Tresor heruntergeladen.','success');
      }catch(error){notify('Patientendokument konnte nicht entschlüsselt werden: '+(error.message||error),'error');}
    }
    function downloadPrintView(item,type){
      if(!item)return;
      var patient=item.patientId?data.patients.find(function(x){return x.id===item.patientId;}):null;
      var linkedCase=item.caseId?data.cases.find(function(x){return x.id===item.caseId;}):null;
      var rows='<p><b>Patient:</b> '+esc(patient?patient.title:'Nicht zugeordnet / nicht verfügbar')+'</p>'+
        (linkedCase?'<p><b>Behandlungsfall:</b> '+esc(linkedCase.title)+'</p>':'')+
        '<p><b>Datum:</b> '+esc(item.date?dateText(item.date):item.grantDate?dateText(item.grantDate):'Nicht angegeben')+'</p>';
      var notice='INTERNE DOKUMENTATION – Angaben vor externer Verwendung prüfen.';
      if(type==='documents'){
        rows+='<p><b>Dokumentart:</b> '+esc(item.documentType||'Nicht angegeben')+'</p>'+
          '<p><b>Datei:</b> '+esc(item.documentFileName||'Keine Datei angehängt')+'</p>'+
          '<p><b>Dateigröße:</b> '+esc(item.documentSize||'0')+' Bytes</p>'+
          '<p><b>Aussteller:</b> '+esc(item.issuer||'Nicht angegeben')+'</p>'+
          '<p><b>Notiz:</b></p><pre>'+esc(item.details||'')+'</pre>';
      }else if(type==='consents'){
        notice='ENTWURF / STATUSDOKUMENTATION – keine elektronische Signatur und keine rechtliche Prüfung.';
        rows+='<p><b>Umfang:</b> '+esc(item.scope||'')+'</p>'+
          '<p><b>Status:</b> '+esc(item.status||'')+'</p>'+
          '<p><b>Erfasst durch:</b> '+esc(item.grantedBy||item.issuer||'')+'</p>'+
          (item.grantDate?'<p><b>Als erteilt dokumentiert am:</b> '+esc(dateText(item.grantDate))+'</p>':'')+
          (item.revokedAt?'<p><b>Widerruf dokumentiert am:</b> '+esc(dateText(item.revokedAt))+'</p>':'')+
          (item.revocationReason?'<p><b>Widerrufsgrund:</b> '+esc(item.revocationReason)+'</p>':'')+
          '<p><b>Notiz:</b></p><pre>'+esc(item.details||'')+'</pre>';
      }else if(type==='referrals'){
        notice='ENTWURF / LOKALE NOTIZ – KEINE OFFIZIELLE ÜBERWEISUNG. HalDo versendet oder stellt keine Überweisung aus.';
        rows+='<p><b>Empfänger:</b> '+esc(item.recipient||'')+'</p>'+
          '<p><b>Anschrift:</b> '+esc(item.recipientAddress||'')+'</p>'+
          '<p><b>Priorität (eigene Markierung):</b> '+esc(item.priority||'Normal')+'</p>'+
          '<p><b>Status:</b> '+esc(item.status||'Entwurf')+'</p>'+
          (item.expiresAt?'<p><b>Gültigkeit laut eigener Notiz bis:</b> '+esc(dateText(item.expiresAt))+'</p>':'')+
          '<p><b>Grund:</b></p><pre>'+esc(item.reason||'')+'</pre>'+
          '<p><b>Weitere Notiz:</b></p><pre>'+esc(item.details||'')+'</pre>';
      }else return;
      var html='<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(item.title)+'</title>'+
        '<style>body{font:14px/1.5 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#172033}h1{font-size:22px}pre{white-space:pre-wrap;font:inherit;border:1px solid #ccd3df;border-radius:8px;padding:10px}.notice{border:2px solid #9a6b00;padding:12px;border-radius:8px;font-weight:700}</style></head><body>'+
        '<h1>'+esc(item.title)+'</h1><p class="notice">'+esc(notice)+'</p>'+rows+
        '<p>Erstellt aus dem lokal entsperrten HalDo Arztbuch. Keine automatische Übermittlung.</p></body></html>';
      var blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='haldo-arztbuch-'+type+'-druckansicht.html';a.rel='noopener';
      document.body.appendChild(a);a.click();a.remove();
      window.setTimeout(function(){URL.revokeObjectURL(url);},15000);
      notify('Interne Druckansicht heruntergeladen.','success');
    }
    function summary(){
      if(!data)return 'HalDo Arztbuch ist gesperrt.';
      return 'HalDo Arztbuch Zusammenfassung. Patienten: '+data.patients.length+'. Behandlungsfälle: '+data.cases.length+'. Arzttermine: '+data.appointments.length+'. Medikamenteneinträge: '+data.medications.length+'. Allergien: '+data.allergies.length+'. Laborwerte: '+data.labs.length+'. Vitalwerte: '+data.vitals.length+'. Pflegeeinträge: '+data.care.length+'. Dokument-Metadaten: '+data.documents.length+'. Überweisungsnotizen: '+data.referrals.length+'. Einwilligungsnachweise: '+data.consents.length+'. Impfdatensätze: '+data.vaccinations.length+'. Notizen: '+data.notes.length+'. Diese Angaben wurden von dir eingetragen und sind keine medizinische Bewertung.';
    }
    function safeAnswer(question){
      var q=String(question||'').toLowerCase();
      if(/labor|blutwert|wert|referenz|normbereich/.test(q))return 'HalDo KI-Leseassistent: Ich kann deine gespeicherten Laborwerte und die vom Labor angegebenen Referenzbereiche vorlesen und übersichtlich darstellen. Referenzbereiche hängen unter anderem vom Labor und der Untersuchung ab. Ich stelle keine Diagnose und bewerte keine Erkrankung.';
      if(/medikament|dosis|tablette|einnahme/.test(q))return 'HalDo KI-Leseassistent: Das Arztbuch dokumentiert nur die Angaben, die du selbst eingetragen hast. Starte, ändere oder beende keine Medikation aufgrund einer App-Antwort. Frage dafür deine Ärztin, deinen Arzt oder eine Apotheke.';
      if(/allerg/.test(q))return 'HalDo KI-Leseassistent: Ich kann deine gespeicherten Allergieangaben vorlesen. Bei einer akuten schweren allergischen Reaktion rufe den örtlichen Notruf. Die App ersetzt keine medizinische Notfallversorgung.';
      if(/überweis|überweisung/.test(q))return 'HalDo KI-Leseassistent: Ich kann deine selbst eingetragenen Überweisungsnotizen und deren Status vorlesen. Die App erstellt, versendet oder prüft keine ärztliche Überweisung.';
      if(/impf|impfung|impfpass/.test(q))return 'HalDo KI-Leseassistent: Ich kann deine selbst dokumentierten Impfdatensätze und eingetragenen Daten vorlesen. Ich gebe keine Impfempfehlungen und berechne keinen medizinischen Impfplan.';
      if(/einwillig|zustimm|consent/.test(q))return 'HalDo KI-Leseassistent: Ich kann dokumentierte Einwilligungsangaben anzeigen. Diese App erzeugt keine rechtlich qualifizierte elektronische Signatur und ersetzt keine rechtliche Prüfung.';
      if(/dokument|befund|arztbrief|bericht/.test(q))return 'HalDo KI-Leseassistent: Ich kann Metadaten zu deinen Befunden und Dokumenten anzeigen. Erlaubte PDF-, Bild- und Textdateien liegen ausschließlich im entsperrten lokalen AES-GCM-Tresor; es gibt keine Cloud-Übertragung.';
      if(/patient|fallakte|behandlungsfall/.test(q))return 'HalDo KI-Leseassistent: Ich kann die lokal gespeicherten Patientendatensätze und verknüpften Behandlungsfälle zählen und anzeigen. Die Einträge sind deine eigene Dokumentation, keine bestätigte Patientenidentität oder medizinische Bewertung.';
      if(/termin|arzt|praxis/.test(q))return 'HalDo KI-Leseassistent: Ich kann deine Arzttermine sortieren und vorlesen. Prüfe wichtige Termine zusätzlich direkt bei der Praxis.';
      if(/zusammenfass|überblick|vorlesen|lies/.test(q))return summary();
      return 'HalDo KI hilft dir, selbst eingetragene Gesundheitsinformationen zu organisieren und vorzulesen. Sie kann keine Diagnose stellen, Laborwerte medizinisch beurteilen oder Medikamente empfehlen. Was möchtest du in deinem Arztbuch nachschlagen?';
    }
    function open(){
      var existingRoot=currentRoot&&currentRoot.isConnected?currentRoot:null;
      var existingWindow=existingRoot?existingRoot.closest('.window'):null;
      if(existingWindow&&existingWindow.style.opacity!=='0'){
        existingWindow.style.display='';
        if(H.Win&&typeof H.Win.focus==='function')H.Win.focus(existingWindow);
        return;
      }
      var pendingWindow=currentWindowId?document.getElementById(currentWindowId):null;
      if(pendingWindow&&pendingWindow.style.opacity!=='0'){
        pendingWindow.style.display='';
        if(H.Win&&typeof H.Win.focus==='function')H.Win.focus(pendingWindow);
        return;
      }
      if(existingRoot||pendingWindow)lock();
      currentRoot=null;currentWindowId=null;
      tab='overview';editingId=null;
      var rootId=uid('hdp154-medical');
      currentWindowId=H.Win.open('🩺 HalDo Arztbuch Pro Max Professionell','<div class="hdp154-root" id="'+esc(rootId)+'"></div>',{w:1120,h:780});
      window.setTimeout(function(){
        var root=document.getElementById(rootId);
        if(root&&root.isConnected)mount(root);
      },65);
    }
    function renderImportPanel(){
      var inputId=uid('ab-import-file');
      return '<div class="hdp154-panel"><b>Verschlüsselte Sicherung wiederherstellen</b><p class="hdp154-muted">Wähle eine zuvor exportierte HalDo-Arztbuch-JSON-Sicherung. Importierte Daten bleiben verschlüsselt und müssen mit der ursprünglichen Passphrase authentifiziert werden.</p><label class="hdp154-label">Ursprüngliche Passphrase</label><input class="hdp154-field" type="password" minlength="8" maxlength="160" autocomplete="current-password" data-ab-import-pass placeholder="Passphrase der Sicherung"><label class="hdp154-label" for="'+esc(inputId)+'">Verschlüsselte Sicherung auswählen</label><input class="hdp154-field" id="'+esc(inputId)+'" type="file" accept=".json,application/json" data-ab-import></div>';
    }
    function renderLock(root,message){
      if(!root||!root.isConnected)return;
      root.classList.remove('hdp154-unlocked');
      var exists=!!storeGet(KEY,null),minimum=exists?8:12;
      root.innerHTML='<div class="hdp154-head"><div><div class="hdp154-title">🩺 HalDo Arztbuch Pro Max Professionell</div><div class="hdp154-sub">Persönliche Gesundheitsakte · verschlüsselter Browser-Tresor</div></div><span class="hdp154-chip">Privater Modus</span></div>'+
        '<div class="hdp154-panel"><div class="hdp154-question">'+(exists?'Tresor entsperren':'Neuen verschlüsselten Tresor erstellen')+'</div>'+
        '<p class="hdp154-muted">Deine Einträge bleiben in diesem Browser gespeichert. Vor dem Speichern werden sie mit AES-GCM verschlüsselt. Halte dein Passwort geheim und erstelle regelmäßig eine verschlüsselte Sicherung.</p>'+
        '<form data-ab-unlock-form><label class="hdp154-label">Passphrase (mindestens '+minimum+' Zeichen)</label><input class="hdp154-field" type="password" name="pass" minlength="'+minimum+'" maxlength="160" autocomplete="'+(exists?'current-password':'new-password')+'" required placeholder="Dein privates Passwort">'+
        (exists?'':'<label class="hdp154-label">Passphrase wiederholen</label><input class="hdp154-field" type="password" name="confirm" minlength="'+minimum+'" maxlength="160" autocomplete="new-password" required placeholder="Passwort wiederholen">')+
        '<div class="hdp154-actions"><button class="hdp154-btn primary" type="submit">'+(exists?'🔓 Tresor entsperren':'🔐 Tresor erstellen')+'</button></div></form>'+
        (message?'<div class="hdp154-feedback" role="status">'+esc(message)+'</div>':'')+
        '<div class="hdp154-foot">Wichtig: Ohne Passphrase kann der Tresor nicht wiederhergestellt werden. Browser-Verschlüsselung schützt gespeicherte Daten, aber nicht vor Schadsoftware oder manipuliertem Website-Code. Dies ist kein Ersatz für die Patientenakte deiner Praxis.</div></div>'+renderImportPanel();
    }
    function addForm(){
      var label=tab==='patients'?'Patient':tab==='cases'?'Behandlungsfall':tab==='appointments'?'Arzttermin':tab==='medications'?'Medikament':tab==='allergies'?'Allergie':tab==='labs'?'Laborwert':tab==='vitals'?'Vitalwert':tab==='care'?'Pflegeeintrag':tab==='documents'?'Dokument / Befund':tab==='referrals'?'Überweisungsnotiz':tab==='consents'?'Einwilligungsnachweis':tab==='vaccinations'?'Impfdatensatz':'Notiz';
      var editingRecord=editingId&&Array.isArray(data[tab])?data[tab].find(function(item){return item.id===editingId;}):null;
      if(editingId&&!editingRecord)editingId=null;
      function raw(name){return editingRecord&&typeof editingRecord[name]==='string'?editingRecord[name]:'';}
      function val(name){return esc(raw(name));}
      var optionalPatientOptions='<option value="">Allgemein / kein Patient</option>'+data.patients.map(function(patient){return '<option value="'+esc(patient.id)+'" '+(raw('patientId')===patient.id?'selected':'')+'>'+esc(patient.title)+'</option>';}).join('');
      var optionalPatientField='<label class="hdp154-label">Patientenbezug (optional)</label><select class="hdp154-field" name="patientId">'+optionalPatientOptions+'</select>';
      var optionalCaseOptions='<option value="">Kein Behandlungsfall</option>'+data.cases.filter(function(caseItem){return !raw('patientId')||caseItem.patientId===raw('patientId');}).map(function(caseItem){return '<option value="'+esc(caseItem.id)+'" '+(raw('caseId')===caseItem.id?'selected':'')+'>'+esc(caseItem.title)+'</option>';}).join('');
      var optionalCaseField='<label class="hdp154-label">Behandlungsfall (optional)</label><select class="hdp154-field" name="caseId">'+optionalCaseOptions+'</select>';
      var titleLabel=tab==='patients'?'Vollständiger Name':tab==='cases'?'Fallbezeichnung':tab==='labs'?'Untersuchung / Laborwert':tab==='allergies'?'Allergen':tab==='medications'?'Name des Medikaments':tab==='vitals'?'Messgröße':tab==='care'?'Pflege-/Betreuungsthema':tab==='documents'?'Dokumenttitel':tab==='referrals'?'Überweisungsgrund / Bezeichnung':tab==='consents'?'Thema der Einwilligung':tab==='vaccinations'?'Impfstoff / Impfung':'Titel';
      var fields='<label class="hdp154-label">'+titleLabel+' *</label><input class="hdp154-field" name="title" maxlength="120" required value="'+val('title')+'">';
      var noCasePatient=tab==='cases'&&data.patients.length===0;
      var noReferralPatient=tab==='referrals'&&data.patients.length===0;
      if(tab==='patients'){
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Geburtsdatum (optional)</label><input class="hdp154-field" type="date" name="birthDate" value="'+val('birthDate')+'"></div><div><label class="hdp154-label">Lokales Aktenzeichen (frei vergeben)</label><input class="hdp154-field" name="patientNumber" maxlength="80" value="'+val('patientNumber')+'" placeholder="Optional, nur innerhalb dieses Tresors"></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Telefon (optional)</label><input class="hdp154-field" type="tel" name="phone" maxlength="60" value="'+val('phone')+'"></div><div><label class="hdp154-label">E-Mail (optional)</label><input class="hdp154-field" type="email" name="email" maxlength="160" value="'+val('email')+'"></div></div>'+
          '<label class="hdp154-label">Adresse (optional)</label><input class="hdp154-field" name="address" maxlength="240" value="'+val('address')+'">'+
          '<label class="hdp154-label">Krankenkasse (optional)</label><input class="hdp154-field" name="insurance" maxlength="160" value="'+val('insurance')+'">'+
          '<label class="hdp154-label">Weitere Angaben (optional)</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000">'+val('details')+'</textarea>'+
          '<p class="hdp154-muted">Persönlicher, lokal gespeicherter Datensatz. Die Kennung ist kein offizieller Versicherten- oder Patientenschlüssel. Vor Nutzung mit echten Patientendaten sind Datenschutz, Rechtsgrundlage und Verantwortlichkeiten gesondert zu prüfen.</p>';
      }else if(tab==='cases'){
        var selectedPatient=raw('patientId');
        var patientOptions=data.patients.map(function(patient){
          return '<option value="'+esc(patient.id)+'" '+(selectedPatient===patient.id?'selected':'')+'>'+esc(patient.title)+(patient.birthDate?' · '+esc(dateText(patient.birthDate)):'')+'</option>';
        }).join('');
        var caseType=raw('caseType'),caseStatus=raw('status');
        fields+='<label class="hdp154-label">Zugehöriger Patient *</label><select class="hdp154-field" name="patientId" required '+(noCasePatient?'disabled':'')+'><option value="">Patient auswählen</option>'+patientOptions+'</select>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Fallart</label><select class="hdp154-field" name="caseType"><option value="Allgemein" '+(caseType==='Allgemein'?'selected':'')+'>Allgemein</option><option value="Ambulant" '+(caseType==='Ambulant'?'selected':'')+'>Ambulant</option><option value="Stationär" '+(caseType==='Stationär'?'selected':'')+'>Stationär</option><option value="Pflege" '+(caseType==='Pflege'?'selected':'')+'>Pflege</option><option value="Nachsorge" '+(caseType==='Nachsorge'?'selected':'')+'>Nachsorge</option><option value="Sonstiges" '+(caseType==='Sonstiges'?'selected':'')+'>Sonstiges</option></select></div><div><label class="hdp154-label">Status</label><select class="hdp154-field" name="status"><option value="Offen" '+(caseStatus==='Offen'||!caseStatus?'selected':'')+'>Offen</option><option value="In Bearbeitung" '+(caseStatus==='In Bearbeitung'?'selected':'')+'>In Bearbeitung</option><option value="Pausiert" '+(caseStatus==='Pausiert'?'selected':'')+'>Pausiert</option><option value="Abgeschlossen" '+(caseStatus==='Abgeschlossen'?'selected':'')+'>Abgeschlossen</option></select></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Einrichtung / Praxis (optional)</label><input class="hdp154-field" name="facility" maxlength="160" value="'+val('facility')+'"></div><div><label class="hdp154-label">Verantwortliche Person (optional)</label><input class="hdp154-field" name="responsible" maxlength="120" value="'+val('responsible')+'"></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Beginn</label><input class="hdp154-field" type="date" name="start" value="'+val('start')+'"></div><div><label class="hdp154-label">Ende</label><input class="hdp154-field" type="date" name="end" value="'+val('end')+'"></div></div>'+
          '<label class="hdp154-label">Fallnotiz (optional)</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000">'+val('details')+'</textarea>'+
          (noCasePatient?'<p class="hdp154-feedback" role="status">Lege zuerst mindestens einen Patientendatensatz an, bevor du einen Behandlungsfall erstellst.</p>':'');
      }else if(tab==='appointments'){
        fields+='<label class="hdp154-label">Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"><label class="hdp154-label">Praxis / Arzt</label><input class="hdp154-field" name="doctor" maxlength="120" value="'+val('doctor')+'"><label class="hdp154-label">Notiz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="1000">'+val('details')+'</textarea>';
      }else if(tab==='medications'){
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Dosierung laut deinem Plan</label><input class="hdp154-field" name="dose" maxlength="120" placeholder="Nur dokumentieren" value="'+val('dose')+'"></div><div><label class="hdp154-label">Einnahmehinweis laut Plan</label><input class="hdp154-field" name="schedule" maxlength="160" value="'+val('schedule')+'"></div></div><div class="hdp154-grid"><div><label class="hdp154-label">Beginn</label><input class="hdp154-field" type="date" name="start" value="'+val('start')+'"></div><div><label class="hdp154-label">Ende</label><input class="hdp154-field" type="date" name="end" value="'+val('end')+'"></div></div><label class="hdp154-label">Notiz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="1000">'+val('details')+'</textarea>';
      }else if(tab==='allergies'){
        var severity=raw('severity');
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Reaktion (deine Angabe)</label><input class="hdp154-field" name="reaction" maxlength="180" value="'+val('reaction')+'"></div><div><label class="hdp154-label">Schweregrad (eigene Dokumentation)</label><select class="hdp154-field" name="severity"><option value="" '+(severity===''?'selected':'')+'>Nicht angegeben</option><option value="Leicht" '+(severity==='Leicht'?'selected':'')+'>Leicht</option><option value="Mittel" '+(severity==='Mittel'?'selected':'')+'>Mittel</option><option value="Schwer" '+(severity==='Schwer'?'selected':'')+'>Schwer</option><option value="Unbekannt" '+(severity==='Unbekannt'?'selected':'')+'>Unbekannt</option></select></div></div><label class="hdp154-label">Notiz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="1000">'+val('details')+'</textarea>';
      }else if(tab==='labs'){
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Ergebnis</label><input class="hdp154-field" name="result" maxlength="80" value="'+val('result')+'"></div><div><label class="hdp154-label">Einheit</label><input class="hdp154-field" name="unit" maxlength="40" value="'+val('unit')+'"></div></div><div class="hdp154-grid"><div><label class="hdp154-label">Referenzbereich laut Labor</label><input class="hdp154-field" name="reference" maxlength="100" value="'+val('reference')+'"></div><div><label class="hdp154-label">Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div></div><label class="hdp154-label">Notiz (optional)</label><textarea class="hdp154-field" name="details" rows="2" maxlength="1000">'+val('details')+'</textarea>';
      }else if(tab==='vitals'){
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Messwert *</label><input class="hdp154-field" name="result" maxlength="80" required placeholder="z. B. 120/80" value="'+val('result')+'"></div><div><label class="hdp154-label">Einheit</label><input class="hdp154-field" name="unit" maxlength="40" placeholder="z. B. mmHg" value="'+val('unit')+'"></div></div><div class="hdp154-grid"><div><label class="hdp154-label">Messdatum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div><div><label class="hdp154-label">Messquelle / Gerät</label><input class="hdp154-field" name="source" maxlength="120" value="'+val('source')+'"></div></div><label class="hdp154-label">Messnotiz / Vergleichsbezug (optional)</label><input class="hdp154-field" name="reference" maxlength="100" value="'+val('reference')+'"><label class="hdp154-label">Zusätzliche Notiz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="1000">'+val('details')+'</textarea><p class="hdp154-muted">Eigene Dokumentation. HalDo bewertet den Messwert nicht medizinisch und leitet daraus keine Diagnose oder Therapie ab.</p>';
      }else if(tab==='care'){
        var careStatus=raw('status');
        fields+='<div class="hdp154-grid"><div><label class="hdp154-label">Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div><div><label class="hdp154-label">Dokumentiert durch</label><input class="hdp154-field" name="performedBy" maxlength="120" value="'+val('performedBy')+'"></div></div><label class="hdp154-label">Pflegeziel (optional)</label><input class="hdp154-field" name="goal" maxlength="240" value="'+val('goal')+'"><label class="hdp154-label">Status</label><select class="hdp154-field" name="status"><option value="" '+(careStatus===''?'selected':'')+'>Nicht angegeben</option><option value="Geplant" '+(careStatus==='Geplant'?'selected':'')+'>Geplant</option><option value="Durchgeführt" '+(careStatus==='Durchgeführt'?'selected':'')+'>Durchgeführt</option><option value="Abweichung" '+(careStatus==='Abweichung'?'selected':'')+'>Abweichung</option><option value="Nicht durchgeführt" '+(careStatus==='Nicht durchgeführt'?'selected':'')+'>Nicht durchgeführt</option></select><label class="hdp154-label">Beobachtung / Ergebnis</label><textarea class="hdp154-field" name="outcome" rows="2" maxlength="1000">'+val('outcome')+'</textarea><label class="hdp154-label">Maßnahme / Betreuungsnotiz *</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000" required>'+val('details')+'</textarea>';
      }else if(tab==='documents'){
        var docPatientOptions='<option value="">Patient auswählen</option>'+data.patients.map(function(patient){return '<option value="'+esc(patient.id)+'" '+(raw('patientId')===patient.id?'selected':'')+'>'+esc(patient.title)+'</option>';}).join('');
        var docCaseOptions='<option value="">Kein Behandlungsfall</option>'+data.cases.filter(function(caseItem){return !raw('patientId')||caseItem.patientId===raw('patientId');}).map(function(caseItem){return '<option value="'+esc(caseItem.id)+'" '+(raw('caseId')===caseItem.id?'selected':'')+'>'+esc(caseItem.title)+'</option>';}).join('');
        fields+='<label class="hdp154-label">Patient *</label><select class="hdp154-field" name="patientId" required>'+docPatientOptions+'</select>'+
          '<label class="hdp154-label">Behandlungsfall (optional)</label><select class="hdp154-field" name="caseId">'+docCaseOptions+'</select>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Dokumenttyp</label><select class="hdp154-field" name="documentType"><option value="Befund" '+(raw('documentType')==='Befund'?'selected':'')+'>Befund</option><option value="Arztbrief" '+(raw('documentType')==='Arztbrief'?'selected':'')+'>Arztbrief</option><option value="Laborbericht" '+(raw('documentType')==='Laborbericht'?'selected':'')+'>Laborbericht</option><option value="Entlassbericht" '+(raw('documentType')==='Entlassbericht'?'selected':'')+'>Entlassbericht</option><option value="Sonstiges" '+(raw('documentType')==='Sonstiges'?'selected':'')+'>Sonstiges</option></select></div><div><label class="hdp154-label">Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div></div>'+
          '<label class="hdp154-label">Datei optional (PDF, PNG, JPG, TXT oder CSV · max. 1 MiB)</label><input class="hdp154-field" type="file" name="documentFile" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,application/pdf,image/png,image/jpeg,text/plain,text/csv">'+
          (raw('documentFileName')?'<p class="hdp154-muted">Bisherige Datei im verschlüsselten Tresor: '+val('documentFileName')+' ('+val('documentSize')+' Bytes). Eine neue Auswahl ersetzt sie.</p>':'')+
          '<label class="hdp154-label">Aussteller / Praxis</label><input class="hdp154-field" name="issuer" maxlength="160" value="'+val('issuer')+'"><label class="hdp154-label">Externes Aktenzeichen (optional)</label><input class="hdp154-field" name="reference" maxlength="100" value="'+val('reference')+'"><label class="hdp154-label">Notiz</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000">'+val('details')+'</textarea>'+
          '<p class="hdp154-muted">Dateiinhalt wird zusammen mit den Metadaten im bestehenden AES-GCM-Tresor verschlüsselt. Höchstens 1 MiB je Datei und 3 MiB insgesamt. Keine Cloud-Übertragung.</p>';
      }else if(tab==='referrals'){
        var referralPatient=raw('patientId');
        var referralOptions=data.patients.map(function(patient){return '<option value="'+esc(patient.id)+'" '+(referralPatient===patient.id?'selected':'')+'>'+esc(patient.title)+'</option>';}).join('');
        var referralStatus=raw('status')||'Entwurf',referralPriority=raw('priority')||'Normal';
        fields+='<label class="hdp154-label">Zugehöriger Patient *</label><select class="hdp154-field" name="patientId" required '+(noReferralPatient?'disabled':'')+'><option value="">Patient auswählen</option>'+referralOptions+'</select>'+optionalCaseField+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div><div><label class="hdp154-label">Status</label><select class="hdp154-field" name="status"><option value="Entwurf" '+(referralStatus==='Entwurf'?'selected':'')+'>Entwurf</option><option value="Zur Prüfung" '+(referralStatus==='Zur Prüfung'?'selected':'')+'>Zur Prüfung</option><option value="Übermittelt" '+(referralStatus==='Übermittelt'?'selected':'')+'>Als übermittelt dokumentiert</option><option value="Ausgestellt" '+(referralStatus==='Ausgestellt'?'selected':'')+'>Als ausgestellt dokumentiert</option><option value="Eingelöst" '+(referralStatus==='Eingelöst'?'selected':'')+'>Als eingelöst dokumentiert</option><option value="Abgeschlossen" '+(referralStatus==='Abgeschlossen'?'selected':'')+'>Abgeschlossen</option></select></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Empfänger / Fachpraxis</label><input class="hdp154-field" name="recipient" maxlength="160" value="'+val('recipient')+'"></div><div><label class="hdp154-label">Priorität (eigene Markierung)</label><select class="hdp154-field" name="priority"><option value="Normal" '+(referralPriority==='Normal'?'selected':'')+'>Normal</option><option value="Dringend" '+(referralPriority==='Dringend'?'selected':'')+'>Dringend</option></select></div></div>'+
          '<label class="hdp154-label">Anschrift (optional)</label><input class="hdp154-field" name="recipientAddress" maxlength="240" value="'+val('recipientAddress')+'">'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Aktenzeichen (optional)</label><input class="hdp154-field" name="referralCode" maxlength="80" value="'+val('referralCode')+'"></div><div><label class="hdp154-label">Gültig bis (eigene Notiz)</label><input class="hdp154-field" type="date" name="expiresAt" value="'+val('expiresAt')+'"></div></div>'+
          '<label class="hdp154-label">Grund / Anlass der Überweisungsnotiz</label><textarea class="hdp154-field" name="reason" rows="2" maxlength="500">'+val('reason')+'</textarea><label class="hdp154-label">Weitere Notiz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="3000">'+val('details')+'</textarea>'+
          '<p class="hdp154-muted">Interne Verlaufsnotiz. HalDo erstellt, prüft oder versendet keine offizielle ärztliche Überweisung.</p>'+(noReferralPatient?'<p class="hdp154-feedback" role="status">Lege zuerst einen Patientendatensatz an, bevor du eine Überweisungsnotiz speicherst.</p>':'');
      }else if(tab==='consents'){
        var consentStatus=raw('status')||'Dokumentiert';
        var consentLocked=!!(editingRecord&&(editingRecord.status==='Erteilt'||editingRecord.status==='Widerrufen'));
        var consentStatusOptions='<option value="Dokumentiert" '+(consentStatus==='Dokumentiert'?'selected':'')+'>Dokumentiert</option><option value="Erteilt" '+(consentStatus==='Erteilt'?'selected':'')+'>Als erteilt dokumentieren</option><option value="Abgelaufen" '+(consentStatus==='Abgelaufen'?'selected':'')+'>Als abgelaufen dokumentieren</option>';
        if(consentStatus==='Widerrufen')consentStatusOptions+='<option value="Widerrufen" selected>Widerrufen (gesperrt)</option>';
        fields+=optionalPatientField+optionalCaseField+
          '<label class="hdp154-label">Art der Einwilligung</label><input class="hdp154-field" name="consentType" maxlength="80" value="'+val('consentType')+'" placeholder="z. B. Datenweitergabe">'+
          '<label class="hdp154-label">Umfang / Thema *</label><textarea class="hdp154-field" name="scope" rows="2" maxlength="300" required '+(consentLocked?'readonly':'')+'>'+val('scope')+'</textarea>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Dokumentationsstatus</label><select class="hdp154-field" name="status" '+(consentLocked?'disabled':'')+'>'+consentStatusOptions+'</select></div><div><label class="hdp154-label">Verantwortliche Stelle / Person</label><input class="hdp154-field" name="issuer" maxlength="160" value="'+val('issuer')+'" '+(consentLocked?'readonly':'')+'></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Erfasst / bestätigt durch (eigene Angabe)</label><input class="hdp154-field" name="grantedBy" maxlength="120" value="'+val('grantedBy')+'" '+(consentLocked?'readonly':'')+'></div><div><label class="hdp154-label">Erteilt am (bei Status „Erteilt“ erforderlich)</label><input class="hdp154-field" type="date" name="grantDate" value="'+val('grantDate')+'" '+(consentLocked?'readonly':'')+'></div></div>'+
          '<div class="hdp154-grid"><div><label class="hdp154-label">Dokumentationsdatum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'" '+(consentLocked?'readonly':'')+'></div><div><label class="hdp154-label">Gültig bis (falls dokumentiert)</label><input class="hdp154-field" type="date" name="validUntil" value="'+val('validUntil')+'" '+(consentLocked?'readonly':'')+'></div></div>'+
          '<label class="hdp154-label">Hinweis / Referenz</label><textarea class="hdp154-field" name="details" rows="2" maxlength="3000" '+(consentLocked?'readonly':'')+'>'+val('details')+'</textarea>'+
          '<p class="hdp154-muted">Interne, manuelle Statusdokumentation. Keine elektronische Signatur und keine Bestätigung der rechtlichen Wirksamkeit. Eine einmal als erteilt gespeicherte Einwilligung wird gesperrt; Widerruf ist nur über die separate Widerrufsaktion mit Grund möglich.</p>';
      }else if(tab==='vaccinations'){
        fields+=optionalPatientField+'<div class="hdp154-grid"><div><label class="hdp154-label">Dokumentiertes Datum</label><input class="hdp154-field" type="date" name="date" value="'+val('date')+'"></div><div><label class="hdp154-label">Aussteller / Praxis</label><input class="hdp154-field" name="issuer" maxlength="160" value="'+val('issuer')+'"></div></div><div class="hdp154-grid"><div><label class="hdp154-label">Chargennummer (optional)</label><input class="hdp154-field" name="lotNumber" maxlength="80" value="'+val('lotNumber')+'"></div><div><label class="hdp154-label">Folgetermin laut Originaleintrag (optional)</label><input class="hdp154-field" type="date" name="nextDue" value="'+val('nextDue')+'"></div></div><label class="hdp154-label">Weitere Angaben (optional)</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000">'+val('details')+'</textarea><p class="hdp154-muted">Nur manuelle Verlaufsdokumentation. Keine Impfempfehlung und keine automatische medizinische Fälligkeitsberechnung.</p>';
      }else{
        fields+='<label class="hdp154-label">Notiz</label><textarea class="hdp154-field" name="details" rows="3" maxlength="3000" required>'+val('details')+'</textarea>';
      }
      return '<form class="hdp154-panel" data-ab-form autocomplete="off" '+(editingRecord?'data-edit-id="'+esc(editingRecord.id)+'"':'')+'><div class="hdp154-ai-title">'+(editingRecord?'✎ '+label+' bearbeiten':'＋ '+label+' hinzufügen')+'</div>'+fields+'<div class="hdp154-actions"><button class="hdp154-btn primary" type="submit" '+((noCasePatient||noReferralPatient)?'disabled':'')+'>'+(editingRecord?'Änderungen verschlüsselt speichern':'Eintrag verschlüsselt speichern')+'</button>'+(editingRecord?'<button class="hdp154-btn" type="button" data-ab-cancel-edit>Abbrechen</button>':'')+'</div></form>';
    }
    function recordsFor(type){
      return data[type].slice().sort(function(a,b){return String(b.createdAt||'').localeCompare(String(a.createdAt||''));});
    }
    function recordHtml(item,type){
      var meta=[];
      if(item.date)meta.push((type==='patients'?'Geburtsdatum: ':'Datum: ')+dateText(item.date));
      if(item.birthDate)meta.push('Geburtsdatum: '+dateText(item.birthDate));
      if(item.doctor)meta.push('Praxis: '+item.doctor);
      if(item.dose)meta.push('Dosierung: '+item.dose);
      if(item.schedule)meta.push('Plan: '+item.schedule);
      if(item.start)meta.push('Beginn: '+dateText(item.start));
      if(item.end)meta.push('Ende: '+dateText(item.end));
      if(item.reaction)meta.push('Reaktion: '+item.reaction);
      if(item.severity)meta.push('Eigene Angabe: '+item.severity);
      if(item.result)meta.push((type==='vitals'?'Messwert: ':'Ergebnis: ')+item.result+' '+(item.unit||''));
      if(item.reference)meta.push((type==='labs'?'Labor-Referenz: ':type==='documents'?'Dokumentreferenz: ':'Mess-/Vergleichsbezug: ')+item.reference);
      if(item.source)meta.push('Messquelle: '+item.source);
      if(item.performedBy)meta.push('Dokumentiert durch: '+item.performedBy);
      if(item.goal)meta.push('Pflegeziel: '+item.goal);
      if(item.status)meta.push('Status: '+item.status);
      if(item.outcome)meta.push('Beobachtung: '+item.outcome);
      if(item.patientNumber)meta.push('Lokales Aktenzeichen: '+item.patientNumber);
      if(item.phone)meta.push('Telefon: '+item.phone);
      if(item.email)meta.push('E-Mail: '+item.email);
      if(item.address)meta.push('Adresse: '+item.address);
      if(item.insurance)meta.push('Krankenkasse: '+item.insurance);
      if(item.patientId){
        var linkedPatient=data.patients.find(function(patient){return patient.id===item.patientId;});
        meta.push('Patient: '+(linkedPatient?linkedPatient.title:'Verknüpfung nicht verfügbar'));
      }
      if(item.documentType)meta.push('Dokumenttyp: '+item.documentType);
      if(item.issuer)meta.push('Aussteller: '+item.issuer);
      if(item.recipient)meta.push('Empfänger: '+item.recipient);
      if(item.recipientAddress)meta.push('Anschrift: '+item.recipientAddress);
      if(item.priority)meta.push('Priorität: '+item.priority);
      if(item.expiresAt)meta.push('Eigene Gültigkeitsnotiz bis: '+dateText(item.expiresAt));
      if(item.reason)meta.push('Grund: '+item.reason);
      if(item.referralCode)meta.push('Aktenzeichen: '+item.referralCode);
      if(item.scope)meta.push('Umfang: '+item.scope);
      if(item.consentType)meta.push('Einwilligungsart: '+item.consentType);
      if(item.grantedBy)meta.push('Erfasst durch: '+item.grantedBy);
      if(item.grantDate)meta.push('Als erteilt dokumentiert am: '+dateText(item.grantDate));
      if(item.validUntil)meta.push('Gültig bis: '+dateText(item.validUntil));
      if(item.revokedAt)meta.push('Widerruf dokumentiert: '+dateText(item.revokedAt));
      if(item.revocationReason)meta.push('Widerrufsgrund: '+item.revocationReason);
      if(item.documentFileName)meta.push('Verschlüsselte Datei: '+item.documentFileName+' · '+item.documentSize+' Bytes');
      if(item.caseId){
        var linkedCase=data.cases.find(function(caseItem){return caseItem.id===item.caseId;});
        meta.push('Behandlungsfall: '+(linkedCase?linkedCase.title:'Fallverknüpfung nicht verfügbar'));
      }
      if(item.lotNumber)meta.push('Chargennummer: '+item.lotNumber);
      if(item.nextDue)meta.push('Folgetermin laut Eintrag: '+dateText(item.nextDue));
      if(item.facility)meta.push('Einrichtung / Praxis: '+item.facility);
      if(item.responsible)meta.push('Verantwortlich: '+item.responsible);
      if(item.caseType)meta.push('Fallart: '+item.caseType);
      if(item.details)meta.push(item.details);
      var lockedConsent=type==='consents'&&(item.status==='Erteilt'||item.status==='Widerrufen');
      var actionHtml='';
      if(type==='documents'&&item.fileData)actionHtml+='<button class="hdp154-btn" type="button" data-ab-doc-download="'+esc(item.id)+'">Datei entschlüsselt herunterladen</button>';
      if(type==='documents'||type==='referrals'||type==='consents')actionHtml+='<button class="hdp154-btn" type="button" data-ab-print="'+esc(item.id)+'" data-ab-type="'+esc(type)+'">Interne Druckansicht</button>';
      if(type==='consents'&&item.status==='Erteilt')actionHtml+='<button class="hdp154-btn danger" type="button" data-ab-revoke="'+esc(item.id)+'">Widerruf dokumentieren</button>';
      if(!lockedConsent)actionHtml+='<button class="hdp154-btn" type="button" data-ab-edit="'+esc(item.id)+'" data-ab-type="'+esc(type)+'">Bearbeiten</button><button class="hdp154-btn danger" type="button" data-ab-delete="'+esc(item.id)+'" data-ab-type="'+esc(type)+'">Eintrag löschen</button>';
      else actionHtml+='<p class="hdp154-muted">Dieser Einwilligungsdatensatz ist gesperrt. Änderungen oder Löschung sind nicht möglich'+(item.status==='Erteilt'?'; ein Widerruf erfordert die separate Aktion mit Begründung.':'.')+'</p>';
      return '<article class="hdp154-record"><strong>'+esc(item.title)+'</strong><small>'+esc(meta.join(' · ')||'Ohne weitere Angaben')+'</small><div class="hdp154-actions">'+actionHtml+'</div></article>';
    }
    function overviewHtml(){
      var next=data.appointments.filter(function(x){return x.date&&x.date>=new Date().toISOString().slice(0,10);}).sort(function(a,b){return a.date.localeCompare(b.date);})[0];
      return '<div class="hdp154-statgrid"><div class="hdp154-stat"><b>'+data.patients.length+'</b><span>Patienten</span></div><div class="hdp154-stat"><b>'+data.cases.length+'</b><span>Behandlungsfälle</span></div><div class="hdp154-stat"><b>'+data.appointments.length+'</b><span>Arzttermine</span></div><div class="hdp154-stat"><b>'+data.medications.length+'</b><span>Medikamente dokumentiert</span></div><div class="hdp154-stat"><b>'+data.labs.length+'</b><span>Laborwerte</span></div><div class="hdp154-stat"><b>'+data.vitals.length+'</b><span>Vitalwerte</span></div><div class="hdp154-stat"><b>'+data.care.length+'</b><span>Pflegeeinträge</span></div><div class="hdp154-stat"><b>'+data.documents.length+'</b><span>Dokument-Metadaten</span></div><div class="hdp154-stat"><b>'+data.referrals.length+'</b><span>Überweisungsnotizen</span></div><div class="hdp154-stat"><b>'+data.consents.length+'</b><span>Einwilligungsnachweise</span></div><div class="hdp154-stat"><b>'+data.vaccinations.length+'</b><span>Impfdatensätze</span></div></div>'+
        '<div class="hdp154-panel"><b>Nächster eingetragener Termin</b><p style="margin-top:6px">'+(next?esc(next.title)+' · '+esc(dateText(next.date)):'Noch kein zukünftiger Termin eingetragen.')+'</p></div>'+
        '<div class="hdp154-panel"><b>Deine Übersicht</b><p>Patienten: '+data.patients.length+' · Fälle: '+data.cases.length+' · Allergien: '+data.allergies.length+' · Vitalwerte: '+data.vitals.length+' · Pflegeeinträge: '+data.care.length+' · Dokumente: '+data.documents.length+' · Überweisungen: '+data.referrals.length+' · Einwilligungen: '+data.consents.length+' · Impfdatensätze: '+data.vaccinations.length+' · Notizen: '+data.notes.length+'</p></div>'+
        '<div class="hdp154-ai"><div class="hdp154-ai-title">🦾 HalDo AI · Arztbuch-Leseassistent</div><p class="hdp154-muted">Frage nach deinen gespeicherten Einträgen oder lasse dir die Übersicht vorlesen. Die Hilfe organisiert und liest Angaben – sie diagnostiziert nicht.</p><form data-ab-ai-form><input class="hdp154-field" name="question" maxlength="220" placeholder="z. B. Lies meine Laborwerte vor" required><div class="hdp154-actions"><button class="hdp154-btn primary" type="submit">HalDo KI fragen</button></div></form><div class="hdp154-feedback" data-ab-ai-answer>HalDo AI ist bereit.</div></div>';
    }
    function renderUnlocked(root){
      if(!root||!root.isConnected||!data)return;
      root.classList.add('hdp154-unlocked');
      var tabs=[['overview','Übersicht'],['patients','Patienten'],['cases','Behandlungsfälle'],['appointments','Arzttermine'],['medications','Medikamente'],['allergies','Allergien'],['labs','Laborwerte'],['vitals','Vitalwerte'],['care','Pflege & Betreuung'],['documents','Dokumente & Befunde'],['referrals','Überweisungen'],['consents','Einwilligungen'],['vaccinations','Impfungen'],['notes','Notizen']];
      var activeTab=tabs.find(function(item){return item[0]===tab;})||tabs[0];
      var html='<div class="hdp154-workspace">'+
        '<nav class="hdp154-nav" aria-label="Arztbuch-Aktennavigation">'+
          '<div class="hdp154-nav-caption">AKTENBEREICHE</div>'+
          '<div class="hdp154-tabs">'+tabs.map(function(t,i){return '<button class="hdp154-tab '+(tab===t[0]?'active':'')+'" data-ab-tab="'+t[0]+'" aria-current="'+(tab===t[0]?'page':'false')+'"><span class="hdp154-tab-index">'+String(i+1).padStart(2,'0')+'</span><span class="hdp154-tab-label">'+esc(t[1])+'</span></button>';}).join('')+'</div>'+
        '</nav>'+
        '<main class="hdp154-main" aria-label="'+esc(activeTab[1])+'">';
      if(tab==='overview') html+=overviewHtml();
      else html+=addForm()+(recordsFor(tab).map(function(item){return recordHtml(item,tab);}).join('')||'<div class="hdp154-empty">Noch keine Einträge in diesem Bereich.</div>');
      html+='</main>'+
        '<aside class="hdp154-context" aria-label="Tresorstatus und sichere Aktionen">'+
          '<div class="hdp154-head"><div><div class="hdp154-title">🩺 HalDo Arztbuch Pro Max Professionell</div><div class="hdp154-sub">HalDo AI · HalDo Voice · Cyborg-Leseassistent</div></div><span class="hdp154-chip">🔐 Entsperrt</span></div>'+
          '<section class="hdp154-context-card"><strong>PRIVATER DATENTRESOR</strong><p>Einträge werden lokal in diesem Browser gespeichert und vor dem Speichern verschlüsselt.</p><p><b>AES-GCM-256</b> · Schlüsselableitung mit PBKDF2-SHA-256.</p><p>Keine automatische Synchronisierung mit einer Arztpraxis oder einem Cloudkonto.</p></section>'+
          '<div class="hdp154-context-actions"><div class="hdp154-nav-caption">SICHERE AKTIONEN</div><button class="hdp154-btn" type="button" data-ab-read>🔊 Übersicht vorlesen</button><button class="hdp154-btn" type="button" data-ab-export>⬇ Verschlüsselte Sicherung</button><button class="hdp154-btn danger" type="button" data-ab-lock>🔒 Tresor sperren</button></div>'+
          '<p class="hdp154-context-foot">Die App dokumentiert Angaben. Sie stellt keine Diagnose, bewertet keine Laborwerte und ersetzt keine ärztliche Beratung oder Praxisakte.</p>'+
        '</aside>'+
      '</div>';
      root.innerHTML=html;
    }
    function renderLock(root,message){
      if(!root||!root.isConnected)return;
      var exists=!!storeGet(KEY,null),minimum=exists?8:12;
      root.innerHTML='<div class="hdp154-head"><div><div class="hdp154-title">🩺 HalDo Arztbuch Pro Max Professionell</div><div class="hdp154-sub">Persönliche Gesundheitsakte · verschlüsselter Browser-Tresor</div></div><span class="hdp154-chip">Privater Modus</span></div>'+
        '<div class="hdp154-panel"><div class="hdp154-question">'+(exists?'Tresor entsperren':'Neuen verschlüsselten Tresor erstellen')+'</div>'+
        '<p class="hdp154-muted">Einträge werden vor dem Speichern mit AES-GCM verschlüsselt. Halte dein Passwort geheim und erstelle regelmäßig eine verschlüsselte Sicherung.</p>'+
        '<form data-ab-unlock-form><label class="hdp154-label">Passphrase (mindestens '+minimum+' Zeichen)</label><input class="hdp154-field" type="password" name="pass" minlength="'+minimum+'" maxlength="160" autocomplete="'+(exists?'current-password':'new-password')+'" required placeholder="Dein privates Passwort">'+
        (exists?'':'<label class="hdp154-label">Passphrase wiederholen</label><input class="hdp154-field" type="password" name="confirm" minlength="'+minimum+'" maxlength="160" autocomplete="new-password" required placeholder="Passwort wiederholen">')+
        '<div class="hdp154-actions"><button class="hdp154-btn primary" type="submit">'+(exists?'🔓 Tresor entsperren':'🔐 Tresor erstellen')+'</button></div></form>'+
        (message?'<div class="hdp154-feedback" role="status">'+esc(message)+'</div>':'')+
        '<div class="hdp154-foot">Ohne Passphrase kann der Tresor nicht wiederhergestellt werden. Die Verschlüsselung schützt gespeicherte Daten, aber nicht vor Schadsoftware oder manipuliertem Website-Code. Dies ist kein Ersatz für die Patientenakte deiner Praxis.</div></div>'+renderImportPanel();
    }
    function mount(root){
      currentRoot=root;
      if(!supportsCrypto()){renderLock(root,'Dieser Browser stellt Web Crypto nicht in einem sicheren Kontext bereit. Öffne HalDo über HTTPS in einem aktuellen Browser.');return;}
      renderLock(root,'');
      var observer=new MutationObserver(function(){
        if(!root.isConnected){
          observer.disconnect();
          if(currentRoot===root){
            unlockGeneration++;unlocked=false;sessionKey=null;data=null;vault=null;editingId=null;currentRoot=null;currentWindowId=null;
          }
        }
      });
      observer.observe(document.body,{childList:true,subtree:true});
      root.addEventListener('change',async function(event){
        var input=event.target.closest('[data-ab-import]');
        if(!input||!input.files||!input.files.length)return;
        var file=input.files[0];input.value='';
        var importAttempt=++importGeneration;
        var unlockAttempt=unlockGeneration;
        if(unlocked){notify('Bitte sperre den aktuellen Tresor vor dem Import einer Sicherung.','error');return;}
        if(!file||file.size<2||file.size>MAX_VAULT_FILE_BYTES){
          renderLock(root,'Die Sicherungsdatei ist leer oder überschreitet die erlaubte Dateigröße von 12 MB.');return;
        }
        try{
          var raw=await file.text();
          if(!root.isConnected||importAttempt!==importGeneration||unlockAttempt!==unlockGeneration||unlocked)return;
          if(raw.length>MAX_VAULT_FILE_BYTES)throw new Error('Die Sicherungsdatei ist zu groß.');
          var imported=JSON.parse(raw);
          validateVault(imported);
          var passInput=root.querySelector('[data-ab-import-pass]');
          var passphrase=passInput?String(passInput.value||''):'';
          if(passInput)passInput.value='';
          if(passphrase.length<8)throw new Error('Bitte gib die ursprüngliche Passphrase mit mindestens 8 Zeichen ein.');
          try{
            await verifyVaultPayload(imported,passphrase);
          }finally{
            passphrase='';
          }
          if(!root.isConnected||importAttempt!==importGeneration||unlockAttempt!==unlockGeneration||unlocked)return;
          var existing=!!storeGet(KEY,null);
          var question=existing
            ?'Die aktuelle verschlüsselte Arztbuch-Akte wird durch diese Sicherung ersetzt. Exportiere deine aktuelle Akte vorher, falls du sie behalten möchtest. Fortfahren?'
            :'Diese verschlüsselte Sicherung in diesem Browser wiederherstellen?';
          if(!window.confirm(question))return;
          if(!root.isConnected||importAttempt!==importGeneration||unlockAttempt!==unlockGeneration||unlocked)return;
          if(!storeSet(KEY,imported)){
            renderLock(root,'Import fehlgeschlagen. Die bisherige Sicherung wurde nicht bestätigt und bleibt erhalten.');return;
          }
          unlockGeneration++;unlocked=false;sessionKey=null;data=null;vault=null;editingId=null;
          renderLock(root,'Verschlüsselte Sicherung übernommen. Entsperre sie mit der ursprünglichen Passphrase.');
          notify('Verschlüsselte Arztbuch-Sicherung übernommen.','success');
        }catch(error){
          if(!root.isConnected)return;
          renderLock(root,'Sicherung ungültig oder beschädigt: '+(error&&error.message||error));
        }
      });
      root.addEventListener('submit',function(event){
        var unlockForm=event.target.closest('[data-ab-unlock-form]');
        if(unlockForm){
          event.preventDefault();
          var attempt=++unlockGeneration;
          var pass=String(unlockForm.elements.pass.value||'');
          var confirmation=unlockForm.elements.confirm?String(unlockForm.elements.confirm.value||''):'';
          var stored=storeGet(KEY,null);
          var submitButton=unlockForm.querySelector('button[type="submit"]');
          if(submitButton)submitButton.disabled=true;
          unlockForm.elements.pass.value='';
          if(unlockForm.elements.confirm)unlockForm.elements.confirm.value='';
          if(!stored){
            if(pass.length<12){renderLock(root,'Für einen neuen Tresor muss die Passphrase mindestens 12 Zeichen lang sein.');return;}
            if(pass!==confirmation){renderLock(root,'Die Passphrasen stimmen nicht überein. Bitte erneut eingeben.');return;}
            var salt=window.crypto.getRandomValues(new Uint8Array(16));
            deriveKey(pass,salt).then(function(key){
              if(attempt!==unlockGeneration||!root.isConnected)return false;
              vault={v:1,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:ITERATIONS,salt:toB64(salt)};
              sessionKey=key;data=emptyData();unlocked=true;
              return encryptAndSave();
            }).then(function(saved){
              if(saved===false||attempt!==unlockGeneration||!root.isConnected)return;
              renderUnlocked(root);notify('HalDo Arztbuch-Tresor erstellt.','success');
            }).catch(function(error){
              if(attempt!==unlockGeneration||!root.isConnected)return;
              lock();renderLock(root,'Tresor konnte nicht erstellt werden: '+(error&&error.message||error));
            });
          }else{
            var decoded;
            try{decoded=validateVault(stored);}
            catch(error){renderLock(root,'Tresorformat ungültig: '+(error&&error.message||error));return;}
            if(pass.length<8){renderLock(root,'Die bestehende Passphrase muss mindestens 8 Zeichen haben.');return;}
            deriveKey(pass,decoded.salt).then(function(key){
              return window.crypto.subtle.decrypt({name:'AES-GCM',iv:decoded.iv},key,decoded.cipher).then(function(plain){
                if(attempt!==unlockGeneration||!root.isConnected)return null;
                var parsed=JSON.parse(decoder.decode(plain));
                if(!validData(parsed))throw new Error('Gespeicherte Einträge haben ein ungültiges Format oder überschreiten die erlaubten Grenzen.');
                return {key:key,parsed:parsed};
              });
            }).then(function(result){
              if(!result||attempt!==unlockGeneration||!root.isConnected)return;
              vault=stored;sessionKey=result.key;data=result.parsed;unlocked=true;
              renderUnlocked(root);notify('HalDo Arztbuch entsperrt.','success');
            }).catch(function(){
              if(attempt!==unlockGeneration||!root.isConnected)return;
              renderLock(root,'Passphrase falsch, Daten beschädigt oder gespeicherter Datensatz ungültig.');
            });
          }
          return;
        }
        var form=event.target.closest('[data-ab-form]');
        if(form){
          event.preventDefault();if(!unlocked||!data)return;
          var type=tab,editId=form.getAttribute('data-edit-id')||'';
          if(!Object.prototype.hasOwnProperty.call(data,type)||!Array.isArray(data[type]))return;
          var index=editId?data[type].findIndex(function(item){return item.id===editId;}):-1;
          if(editId&&index<0){editingId=null;renderUnlocked(root);notify('Der zu bearbeitende Eintrag wurde nicht gefunden.','error');return;}
          var previous=index>=0?data[type][index]:null;
          if(type==='consents'&&previous&&(previous.status==='Erteilt'||previous.status==='Widerrufen')){
            notify('Eine erteilte oder widerrufene Einwilligung ist gesperrt. Nutze ausschließlich die separate Widerrufsaktion.','error');return;
          }
          var record=index>=0?Object.assign({},previous):{id:uid(type==='patients'?'patient':type==='cases'?'case':'arztbuch'),createdAt:new Date().toISOString()};
          record.title=form.elements.title.value.trim();
          if(!record.title){notify('Bitte einen Titel eingeben.','error');return;}
          ['date','birthDate','patientId','caseId','patientNumber','phone','email','address','insurance','facility','responsible','caseType','doctor','dose','schedule','start','end','reaction','severity','result','unit','reference','source','performedBy','goal','status','outcome','documentType','issuer','recipient','recipientAddress','reason','priority','expiresAt','referralCode','scope','consentType','grantDate','grantedBy','validUntil','revokedAt','lotNumber','nextDue','details'].forEach(function(k){
            if(form.elements[k])record[k]=String(form.elements[k].value||'').trim();
            else if(k!=='caseId')delete record[k];
          });
          if(type==='patients'&&record.patientNumber){
            var duplicateNumber=data.patients.find(function(patient){return patient.id!==record.id&&String(patient.patientNumber||'').trim().toLowerCase()===record.patientNumber.trim().toLowerCase();});
            if(duplicateNumber){notify('Dieses lokale Aktenzeichen ist bereits einem anderen Patientendatensatz zugeordnet.','error');return;}
          }
          if(type==='cases'||type==='referrals'){
            var linkedPatient=data.patients.find(function(patient){return patient.id===record.patientId;});
            if(!linkedPatient){notify('Bitte wähle einen vorhandenen Patientendatensatz für diesen Eintrag.','error');return;}
            if(type==='cases'&&record.start&&record.end&&record.end<record.start){notify('Das Fallende darf nicht vor dem Fallbeginn liegen.','error');return;}
          }
          if(type==='documents'){
            if(record.patientId&&!data.patients.some(function(patient){return patient.id===record.patientId;})){
              notify('Der ausgewählte Patient ist nicht vorhanden.','error');return;
            }
            if(record.caseId){
              var documentCase=data.cases.find(function(caseItem){return caseItem.id===record.caseId;});
              if(!documentCase||documentCase.patientId!==record.patientId){notify('Der Behandlungsfall muss zum ausgewählten Patienten gehören.','error');return;}
            }
            var selectedDocument=form.elements.documentFile&&form.elements.documentFile.files?form.elements.documentFile.files[0]:null;
            if(selectedDocument){
              if(!record.patientId){notify('Eine Datei kann nur mit einem Patientendatensatz verknüpft werden.','error');return;}
              var documentMime=documentMimeFromFile(selectedDocument);
              if(!documentMime||selectedDocument.size<1||selectedDocument.size>MAX_DOCUMENT_BYTES||
                String(selectedDocument.name||'').length>180){
                notify('Datei nicht unterstützt. Erlaubt sind PDF, PNG, JPG, TXT oder CSV bis 1 MiB und maximal 180 Zeichen Dateiname.','error');return;
              }
              var otherDocumentBytes=data.documents.reduce(function(total,item){return total+(item.id===record.id?0:Number(item.documentSize||0));},0);
              if(otherDocumentBytes+selectedDocument.size>MAX_DOCUMENT_TOTAL_BYTES){
                notify('Das Gesamtlimit von 3 MiB für verschlüsselte Anhänge würde überschritten.','error');return;
              }
              var uploadGeneration=unlockGeneration,uploadRoot=root;
              selectedDocument.arrayBuffer().then(function(buffer){
                if(!uploadRoot.isConnected||currentRoot!==uploadRoot||uploadGeneration!==unlockGeneration||!unlocked)return;
                var bytes=new Uint8Array(buffer);
                if(bytes.length!==selectedDocument.size||!validateDocumentBytes(bytes,documentMime)){
                  notify('Dateiinhalt passt nicht zum erlaubten Typ oder ist beschädigt. Es wurde nichts gespeichert.','error');return;
                }
                record.fileData=toB64(bytes);
                record.documentFileName=String(selectedDocument.name||'Patientendokument').trim();
                record.documentMimeType=documentMime;
                record.documentSize=String(bytes.length);
                persistRecord(type,record,index,previous,uploadRoot,'Datei und Dokumentmetadaten verschlüsselt gespeichert.');
              }).catch(function(error){
                if(uploadRoot.isConnected&&uploadGeneration===unlockGeneration)notify('Datei konnte nicht gelesen werden: '+(error.message||error),'error');
              });
              return;
            }
          }
          if(type==='referrals'){
            if(!record.recipient||!record.reason){notify('Bitte Empfänger und Grund der Überweisungsnotiz eingeben.','error');return;}
            if(record.priority&&['Normal','Dringend'].indexOf(record.priority)<0){notify('Ungültige Priorität.','error');return;}
            if(record.date&&record.expiresAt&&record.expiresAt<record.date){notify('Das Gültigkeitsende darf nicht vor dem Datum der Notiz liegen.','error');return;}
            if(record.caseId){
              var referralCase=data.cases.find(function(caseItem){return caseItem.id===record.caseId;});
              if(!referralCase||referralCase.patientId!==record.patientId){notify('Der Behandlungsfall muss zum ausgewählten Patienten gehören.','error');return;}
            }
          }
          if(type==='consents'){
            if(record.status==='Widerrufen'){notify('Ein Widerruf kann nur über die separate Widerrufsaktion dokumentiert werden.','error');return;}
            if(record.date&&record.validUntil&&record.validUntil<record.date){notify('Das Gültigkeitsende darf nicht vor dem Dokumentationsdatum liegen.','error');return;}
            if(record.date&&record.revokedAt&&record.revokedAt<record.date){notify('Das Widerrufsdatum darf nicht vor dem Dokumentationsdatum liegen.','error');return;}
            if(record.status==='Erteilt'){
              if(!record.grantedBy||!record.grantDate){notify('Für eine erteilte Einwilligung sind Name der dokumentierenden Person und Erteilt-am-Datum erforderlich.','error');return;}
              if(!/^\d{4}-\d{2}-\d{2}$/.test(record.grantDate)){notify('Bitte ein gültiges Erteilt-am-Datum wählen.','error');return;}
              if(!window.confirm('Diese Einwilligung als erteilt dokumentieren? Dies ist eine manuelle Statusnotiz, keine elektronische Signatur. Nach dem Speichern ist der Datensatz gesperrt.'))return;
            }
          }
          persistRecord(type,record,index,previous,root,index>=0?'Änderung verschlüsselt gespeichert.':'Eintrag verschlüsselt gespeichert.');
        }
      });
      root.addEventListener('click',function(event){
        var b=event.target.closest('button');if(!b||!root.contains(b))return;
        if(b.dataset.abTab){tab=b.dataset.abTab;editingId=null;renderUnlocked(root);return;}
        if(b.dataset.abEdit){
          var editType=b.dataset.abType,editRecordId=b.dataset.abEdit;
          if(!data||!DATA_CATEGORIES.includes(editType)||!Array.isArray(data[editType])||
            !data[editType].some(function(item){return item.id===editRecordId;}))return;
          tab=editType;editingId=editRecordId;renderUnlocked(root);return;
        }
        if(b.hasAttribute('data-ab-cancel-edit')){editingId=null;renderUnlocked(root);return;}
        if(b.hasAttribute('data-ab-lock')){lock();notify('HalDo Arztbuch wurde gesperrt.');return;}
        if(b.hasAttribute('data-ab-read')){speak(summary());return;}
        if(b.hasAttribute('data-ab-export')){
          if(!vault){notify('Kein Tresor zum Sichern vorhanden.','error');return;}
          var blob=new Blob([JSON.stringify(vault,null,2)],{type:'application/json'});
          var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='haldo-arztbuch-verschluesselte-sicherung.json';document.body.appendChild(a);a.click();a.remove();window.setTimeout(function(){URL.revokeObjectURL(url);},1500);notify('Verschlüsselte Sicherung exportiert.','success');return;
        }
        if(b.dataset.abDocDownload){
          var documentRecord=data.documents.find(function(item){return item.id===b.dataset.abDocDownload;});
          if(!documentRecord){notify('Dokumentdatensatz nicht gefunden.','error');return;}
          downloadMedicalDocument(documentRecord);return;
        }
        if(b.dataset.abPrint){
          var printType=b.dataset.abType,printRecord=data[printType]&&data[printType].find(function(item){return item.id===b.dataset.abPrint;});
          if(!printRecord||['documents','referrals','consents'].indexOf(printType)<0){notify('Druckdatensatz nicht gefunden.','error');return;}
          downloadPrintView(printRecord,printType);return;
        }
        if(b.dataset.abRevoke){
          var consentIndex=data.consents.findIndex(function(item){return item.id===b.dataset.abRevoke;});
          if(consentIndex<0||data.consents[consentIndex].status!=='Erteilt'){
            notify('Nur eine als erteilt dokumentierte Einwilligung kann hier widerrufen werden.','error');return;
          }
          var consentBefore=Object.assign({},data.consents[consentIndex]);
          var revocationReason=window.prompt('Widerrufsgrund dokumentieren (erforderlich):','');
          if(revocationReason===null)return;
          revocationReason=String(revocationReason).trim();
          if(!revocationReason||revocationReason.length>1000){notify('Bitte einen Widerrufsgrund mit 1 bis 1000 Zeichen eingeben.','error');return;}
          if(!window.confirm('Widerruf am '+dateText(new Date().toISOString().slice(0,10))+' dauerhaft dokumentieren? Der Status kann nicht zurückgesetzt werden.'))return;
          var revokedConsent=Object.assign({},consentBefore,{
            status:'Widerrufen',
            revokedAt:new Date().toISOString().slice(0,10),
            revocationReason:revocationReason,
            grantedBy:consentBefore.grantedBy||consentBefore.issuer||'Altbestand – nicht separat erfasst',
            grantDate:consentBefore.grantDate||consentBefore.date||''
          });
          persistRecord('consents',revokedConsent,consentIndex,consentBefore,root,'Widerruf verschlüsselt dokumentiert. Der Eintrag bleibt gesperrt.');
          return;
        }
        if(b.dataset.abDelete){
          var type=b.dataset.abType,id=b.dataset.abDelete;
          if(!data||!Array.isArray(data[type]))return;
          if(type==='consents'){
            var protectedConsent=data.consents.find(function(item){return item.id===id;});
            if(protectedConsent&&(protectedConsent.status==='Erteilt'||protectedConsent.status==='Widerrufen')){
              notify('Erteilte oder widerrufene Einwilligungsnachweise können nicht gelöscht werden.','error');return;
            }
          }
          if(type==='cases'&&DATA_CATEGORIES.some(function(category){return category!=='cases'&&data[category].some(function(item){return item.caseId===id;});})){
            notify('Dieser Behandlungsfall wird noch von Dokumenten, Einwilligungen oder Überweisungsnotizen verwendet. Verknüpfungen zuerst neu zuordnen.','error');return;
          }
          if(type==='patients'&&DATA_CATEGORIES.some(function(category){return category!=='patients'&&data[category].some(function(item){return item.patientId===id;});})){
            notify('Dieser Patient ist noch mit einem verknüpften Arztbuch-Eintrag verbunden. Entferne oder ordne die verknüpften Einträge zuerst neu zu.','error');return;
          }
          if(!window.confirm('Diesen Eintrag wirklich löschen?'))return;
          var previousRecords=data[type].slice();
          data[type]=data[type].filter(function(x){return x.id!==id;});
          encryptAndSave().then(function(){renderUnlocked(root);notify('Eintrag gelöscht.','success');}).catch(function(e){
            data[type]=previousRecords;renderUnlocked(root);
            notify('Löschen fehlgeschlagen: '+(e.message||e)+' Der vorherige Tresor bleibt erhalten.','error');
          });return;
        }
      });
      root.addEventListener('submit',function(event){
        var form=event.target.closest('[data-ab-ai-form]');if(!form)return;
        event.preventDefault();
        var answer=safeAnswer(form.elements.question.value);
        var node=root.querySelector('[data-ab-ai-answer]');if(node)node.textContent=answer;
        speak(answer);
      });
      if(H.AppVoice&&H.AppVoice.attach)H.AppVoice.attach('arztbuch');
    }
    return {open:open,summary:summary,version:'154.3.0',lock:lock};
  })();

  console.info('[HalDo Arztbuch] Canonical v154.3.0 module loaded from HalDo/apps/arztbuch.');
})();
