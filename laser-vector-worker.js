importScripts('laser-vectorizer.js');
self.onmessage=function(event){try{const result=FabVector.convert(event.data);self.postMessage({id:event.data.id,result});}catch(error){self.postMessage({id:event.data.id,error:error.message||'No se pudo vectorizar esta imagen.'});}};
