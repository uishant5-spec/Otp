WhatsApp OTP Server - Quick Start
1. Test (local): .env.example ko .env naam se copy karein (DEV_MODE=1 rahega)
   npm install
   node --env-file=.env server.js
   OTP terminal mein dikhega. http://localhost:3000 kholein.
2. Online: GitHub par daalein -> Render.com -> New Blueprint (render.yaml apne aap set karega)
3. Asli WhatsApp: Render mein WA_TOKEN aur WA_PHONE_ID bharein, DEV_MODE=0 karein
   (Meta WhatsApp Cloud API + approved authentication template "otp_login" chahiye)
4. ALLOWED_ORIGIN ko apni voting site ke address par set karein.
5. Voting HTML mein OTP_API = "https://AAPKA-RENDER-LINK" daalein.
