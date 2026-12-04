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
put('zariAccess/members/'+user['localId'],dict(email=email,role='Owner'))
product=dict(id='royal',name='Test rice',kind='basmati',image='royal.webp',sizes=['5 kg'],status='Published')
put('zariBusiness/published/products/royal',product)
put('zariBusiness/rates/royal',125)
put('zariBusiness/inquiries/test',dict(name='Test buyer',company='',region='',message='',quantity='2 kg',pack='5 kg',product='Test rice',stage='New',type='Wholesale',createdAt=1796371200000,email='buyer@example.invalid'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    g=b.new_page();errors=[];g.on('pageerror',lambda e:errors.append(str(e)))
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
    assert not errors,errors
    print('React owner login, module navigation, inquiry-to-quotation, finalization, PDF download, acceptance and confirmed order verified in emulator.')
