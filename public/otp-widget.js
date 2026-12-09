/* Voting site mein ye ek line daalein:
   <script src="https://AAPKA-OTP-SERVER/otp-widget.js"></script>
   Phir:  const {phone, token} = await OtpLogin.verify();            */
(function () {
  var API = (document.currentScript && document.currentScript.src || '').replace(/\/otp-widget\.js.*$/, '');
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  window.OtpLogin = {
    api: API,
    verify: function () {
      return new Promise(function (resolve, reject) {
        var m = el('<div style="position:fixed;inset:0;background:#0008;display:flex;align-items:center;justify-content:center;z-index:99999;font-family:system-ui,sans-serif">' +
          '<div style="background:#fff;color:#111;border-radius:14px;padding:22px;width:90%;max-width:340px">' +
          '<h3 style="margin:0 0 10px">WhatsApp se verify karein</h3>' +
          '<input id="o_ph" type="tel" placeholder="919876543210" style="width:100%;padding:11px;font-size:16px;box-sizing:border-box;margin:4px 0">' +
          '<input id="o_cd" inputmode="numeric" maxlength="6" placeholder="6-digit OTP" style="display:none;width:100%;padding:11px;font-size:16px;box-sizing:border-box;margin:4px 0">' +
          '<button id="o_bt" style="width:100%;padding:12px;font-size:16px;background:#25d366;color:#fff;border:0;border-radius:8px;margin-top:6px">OTP bhejein</button>' +
          '<div id="o_er" style="color:#c00;font-size:14px;min-height:20px;margin-top:6px"></div>' +
          '<button id="o_x" style="background:none;border:0;color:#666;width:100%">Cancel</button></div></div>');
        document.body.appendChild(m);
        var $ = function (i) { return m.querySelector('#' + i); }, step = 1;
        function post(u, b) { return fetch(API + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().then(function (d) { d._ok = r.ok; return d; }); }); }
        $('o_x').onclick = function () { m.remove(); reject(new Error('cancelled')); };
        $('o_bt').onclick = function () {
          $('o_er').textContent = '';
          if (step === 1) post('/api/send-otp', { phone: $('o_ph').value }).then(function (d) {
            if (!d._ok) return $('o_er').textContent = d.error;
            step = 2; $('o_ph').style.display = 'none'; $('o_cd').style.display = 'block'; $('o_bt').textContent = 'Verify'; $('o_cd').focus();
          });
          else post('/api/verify-otp', { phone: $('o_ph').value, code: $('o_cd').value }).then(function (d) {
            if (!d._ok) return $('o_er').textContent = d.error;
            m.remove(); resolve({ phone: d.phone, token: d.token, alreadyVoted: d.alreadyVoted });
          });
        };
      });
    },
    claimVote: function (token) {
      return fetch(API + '/api/claim-vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token }) })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return true; }); });
    }
  };
})();
