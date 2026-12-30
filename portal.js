

    const gateButton = document.getElementById('gateButton');
    const gateRoutes = document.getElementById('gateRoutes');
    const gateLabel = document.getElementById('gateLabel');

    gateButton.addEventListener('click', function () {

      const isOpen = gateRoutes.classList.toggle('is-open');

      gateButton.setAttribute('aria-expanded', String(isOpen));

      gateRoutes.setAttribute('aria-hidden', String(!isOpen));

      gateRoutes.inert = !isOpen;

      gateLabel.textContent = isOpen
        ? 'FECHAR DIGITAL GATE'
        : 'ABRIR DIGITAL GATE';

    });

  
const giftButton=document.getElementById('giftButton');
const giftDialog=document.getElementById('yearGift');
if(giftButton && giftDialog){giftButton.addEventListener('click',()=>giftDialog.showModal());document.getElementById('closeGift').addEventListener('click',()=>giftDialog.close());giftDialog.addEventListener('click',e=>{if(e.target===giftDialog)giftDialog.close();});giftDialog.addEventListener('close',()=>giftButton.focus());}
