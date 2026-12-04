"""Run against the local demo project only, with VITE_USE_EMULATORS=true."""
import json, secrets
from urllib.request import Request, urlopen
from playwright.sync_api import sync_playwright
def req(url,data,method='POST'):
    assert url.startswith('http://127.0.0.1:')
    return json.load(urlopen(Request(url,method=method,data=json.dumps(data).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer owner'})))
email='desk-'+secrets.token_hex(4)+'@example.invalid'
password=secrets.token_urlsafe(18)
user=req('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=local-demo',dict(email=email,password=password,returnSecureToken=True))
req('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:update?key=local-demo',dict(localId=user['localId'],emailVerified=True))
root='http://127.0.0.1:9000/'
def put(path,value):
    return req(root+path+'.json?ns=demo-zari-default-rtdb',value,'PUT')
req('http://127.0.0.1:8088/v1/projects/demo-zari/databases/(default)/documents/admins/'+user['localId'],{'fields':{'email':{'stringValue':email},'role':{'stringValue':'Owner'}}},'PATCH')
put('zariAccess/members/'+user['localId'],dict(email=email,role='Owner'))
product=dict(id='royal',name='Test rice',kind='basmati',image='royal.webp',sizes=['5 kg'],status='Published')
put('zariBusiness/published/products/royal',product)
put('zariBusiness/rates/royal',125)
put('zariBusiness/inquiries/test',dict(name='Test buyer',company='',region='',message='',quantity='2 kg',pack='5 kg',product='Test rice',stage='New',type='Wholesale',createdAt=1796371200000,email='buyer@example.invalid'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    g=b.new_page(viewport={'width':1600,'height':1000});errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
    g.goto('http://127.0.0.1:5180/');g.get_by_label('Work email').fill(email);g.get_by_label('Password',exact=True).fill(password);g.get_by_role('button',name='Sign in',exact=True).click()
    for page in ['Dashboard','Live Rice Rates','Products','Business Inquiries','Quotations','Analytics','Revenue Tracker','Recipes & Recommendations','Notifications','Business Settings']:
        g.get_by_role('link',name=page,exact=True).click(timeout=10000)
        g.get_by_role('heading',name=page,exact=True,level=1).wait_for();g.wait_for_timeout(150)
        assert 'PERMISSION_DENIED' not in g.locator('body').inner_text()
    g.get_by_role('link',name='Business Inquiries',exact=True).click();g.get_by_role('button',name='Open',exact=True).first.click();g.get_by_role('button',name='Create quotation').click()
    g.get_by_label('valid',exact=True).fill('2030-12-30')
    g.get_by_role('button',name='Finalized',exact=True).click();g.get_by_text('Quotation saved.',exact=True).wait_for()
    with g.expect_download() as pdf:g.get_by_role('button',name='Download PDF').click()
    assert pdf.value.suggested_filename.endswith('.pdf')
    g.get_by_role('button',name='Accepted',exact=True).click()
    g.get_by_role('button',name='Record order',exact=True).click()
    g.get_by_label('reference',exact=True).fill('T-'+secrets.token_hex(4));g.get_by_label('quantity',exact=True).fill('2');g.get_by_label('Confirmed order value · INR').fill('250');g.on('dialog',lambda d:d.accept());g.get_by_role('button',name='Confirm order',exact=True).click();
    try:g.get_by_text('Order recorded.',exact=True).wait_for(timeout=4500)
    except Exception:
        print(g.locator('body').inner_text()[-2000:],g.locator(':invalid').evaluate_all('(els)=>els.map(e=>[e.name,e.validationMessage])'));raise
    from pathlib import Path
    project=Path(__file__).resolve().parents[2]
    def storefront(route):
        path=route.request.url.split('/preview/',1)[1].split('?')[0] or 'index.html'
        source=(project/path).resolve()
        if source.is_relative_to(project) and source.is_file():route.fulfill(path=source)
        else:route.abort()
    g.route('**/preview/**',storefront)
    g.route('https://zari-rice.web.app/assets/pearl.webp',lambda r:r.fulfill(path=project/'assets/pearl.webp'))
    g.route('**/*firebasedatabase.app/**',lambda r:r.fulfill(body='null',content_type='application/json',headers={'Access-Control-Allow-Origin':'*'}) if r.request.method=='GET' else r.abort())
    g.get_by_role('link',name='Website Editor',exact=True).click()
    frame=g.frame_locator('iframe')
    pin=frame.get_by_role('button',name='Edit image: Four proposed',exact=False)
    pin.click(timeout=45000)
    g.get_by_label('Image link or media reference').fill('https://zari-rice.web.app/assets/pearl.webp')
    g.get_by_role('button',name='Apply to preview').click()
    g.get_by_text('Preview updated.',exact=True).wait_for()
    assert frame.locator('[data-slot="page-1"]').get_attribute('src').endswith('/pearl.webp')
    g.get_by_role('button',name='Publish selected').click()
    g.get_by_text('Selected change published.',exact=True).wait_for()
    g.get_by_role('button',name='Restore original',exact=True).click()
    g.get_by_text('Original previewed.',exact=True).wait_for()
    g.get_by_label('Upload image').set_input_files(project/'assets/paddy.webp')
    g.get_by_text('Original file stored privately.',exact=True).wait_for(timeout=10000)
    g.get_by_role('button',name='Apply to preview').click()
    g.get_by_text('Preview updated.',exact=True).wait_for()
    assert frame.locator('[data-slot="page-1"]').get_attribute('src').startswith('blob:')
    print('Gallery upload, Firestore chunk retrieval and preview verified.')
    print('Storefront image icon, inspector, URL replacement, emulator publication and original preview verified.')
    assert not errors,errors
    print('React owner login, module navigation, inquiry-to-quotation, finalization, PDF download, acceptance and confirmed order verified in emulator.')
