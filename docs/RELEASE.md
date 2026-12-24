# النشر

## مرة واحدة: مفتاح التوقيع

ينشئه صاحب المستودع بنفسه، ولا يوضع في المستودع أبدًا. في Termux:

```sh
pkg install -y openssl-tool
cd ~ && umask 077
openssl req -x509 -newkey rsa:2048 -sha256 -days 10950 -nodes -subj "/CN=Hayati" -keyout k.pem -out c.pem
openssl pkcs12 -export -inkey k.pem -in c.pem -name hayati -out hayati.p12
openssl base64 -in hayati.p12 -out hayati.txt && rm k.pem c.pem
cat hayati.txt
```

الأمر الرابع يطلب كلمة سر جديدة مرتين. اختر كلمة قوية من حروف وأرقام إنجليزية.

ثم في موقع GitHub: **Settings › Secrets and variables › Actions › New repository secret**

| الاسم | القيمة |
|---|---|
| `KEYSTORE_BASE64` | كل ما طبعه `cat hayati.txt` |
| `KEYSTORE_PASSWORD` | كلمة السر التي اخترتها |

**احفظ `hayati.p12` وكلمة السر في مكان آمن خارج الهاتف.** إن ضاع أحدهما فلن تُثبَّت التحديثات فوق النسخ القديمة، ولا يمكن استعادته من GitHub.

## كل إصدار

من تبويب **Actions › نشر إصدار › Run workflow**، اكتب الرقم (مثل `0.1.0`) ثم اضغط Run. أو ادفع وسمًا مثل `v0.1.0`.

يُحسب `versionCode` من الرقم تلقائيًا (`1.2.3` تصبح `1002003`)، ويُرفض أي رقم ليس أحدث من آخر إصدار.
