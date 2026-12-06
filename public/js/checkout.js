// El botón Pedir se habilita cuando el cliente selecciona una dirección
document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('[data-checkout-form]');

    if (!form) {
        return;
    }

    const submit = form.querySelector('[data-checkout-submit]');
    const update = () => {
        submit.disabled = !form.querySelector('input[name="addressId"]:checked');
    };

    form.addEventListener('change', update);
    update();
});
