document.querySelectorAll("form").forEach(function(form) {
    form.addEventListener("submit", function(event) {
        event.preventDefault();

        const password = form.querySelector("#password").value;
        const konfirmasi = form.querySelector("#konfirmasi_password").value;

        if (password !== konfirmasi) {
            alert("Password dan konfirmasi password tidak sama!");
            return;
        }

        window.location.href = "login.html";
    });
});
const tombolLogin = document.getElementById("tombolLogin");

if (tombolLogin) {
    tombolLogin.addEventListener("click", function() {
        alert("Login berhasil!");
    });
}