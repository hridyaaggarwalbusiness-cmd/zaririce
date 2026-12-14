// Both Hosting sites share these HTTPS database endpoints.
const ZariBusiness = (() => {
  // Local previews use bundled data; no test submissions reach the production database.
  const localPreview = location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname) || location.pathname.startsWith('/preview/') || /--[^.]+\.web\.app$/.test(location.hostname);
  const previewError = () => new Error('Local preview only. No data has been sent. Submit on the deployed website.');
  const base = 'https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app/zariBusiness/';
  async function request(path, options = {}, token) {
    if(localPreview){if(!options.method || options.method==='GET')return null;throw previewError();}
    const url = new URL(base + path + '.json');
    if (token) url.searchParams.set('auth', token);
    const response = await fetch(url, {cache:'no-store', ...options});
    if (!response.ok) throw new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Use the verified mill administrator account.' : 'The service is unavailable. Please try again.');
    return response.json();
  }
  function write(path, data, token) {
    return request(path, {method:'PUT', body:JSON.stringify(data)}, token);
  }
  let session;
  async function identity(){
    if(localPreview)throw previewError();
    if(!session)session=(async()=>{
      const [app,accounts,config]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),fetch('/__/firebase/init.json').then(r=>r.json())]);
      const auth=accounts.getAuth(app.initializeApp(config,'storefront'));
      await auth.authStateReady();return auth.currentUser || (await accounts.signInAnonymously(auth)).user;
    })().catch(e=>{session=null;throw e;});
    return session;
  }
  async function submitInquiry(id,item){
    const user=await identity(), url=new URL(base.slice(0,-1)+'.json');
    url.searchParams.set('auth',await user.getIdToken());
    const response=await fetch(url,{method:'PATCH',body:JSON.stringify({['inquiries/'+id]:item,['submissionClock/'+user.uid]:{'.sv':'timestamp'}})});
    if(!response.ok)throw Error('Please wait one minute before submitting another request.');
  }
  async function publishReview(id,review){
    const user=await identity();
    const timestamp={'.sv':'timestamp'};
    const url=new URL(base.slice(0,-1)+'.json');
    url.searchParams.set('auth',await user.getIdToken());
    const response=await fetch(url,{method:'PATCH',body:JSON.stringify({
      ['customerReviews/'+id]:{...review,createdAt:timestamp},
      ['reviewClock/'+user.uid]:{id,at:timestamp}
    })});
    if(!response.ok)throw Error('Your review could not be posted. Please wait a minute and try again.');
  }
  return {localPreview, request, write, identity, submitInquiry, publishReview, imagesURL:base + "images.json", ratesURL:base + "rates.json"};
})();
