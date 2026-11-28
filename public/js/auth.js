document.addEventListener('DOMContentLoaded', () => {
    const buttons = document.querySelectorAll(
        '[data-password-toggle]'
    );

    buttons.forEach(button => {
        button.addEventListener('click', () => {
            const inputId =
                button.dataset.passwordToggle;

            const input =
                document.getElementById(inputId);

            if (!input) {
                return;
            }

            const isHidden =
                input.type === 'password';

            input.type = isHidden
                ? 'text'
                : 'password';

            button.textContent = isHidden
                ? 'Ocultar'
                : 'Mostrar';

            button.setAttribute(
                'aria-label',
                isHidden
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
            );

            button.setAttribute(
                'aria-pressed',
                String(isHidden)
            );
        });
    });
});