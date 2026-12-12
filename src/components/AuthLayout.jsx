import logo from "../assets/al-ruqi-mark.jpg";

/**
 * The frame shared by the login and setup pages: brand above, one card below.
 * `wide` gives the setup page room for the QR code and its form.
 */
function AuthLayout({ children, wide = false }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-base-200 px-4 py-8">
      <div className="flex items-center gap-3">
        <img src={logo} alt="" className="size-12 rounded-xl bg-logo-plate object-contain p-1" />
        <span className="text-2xl font-bold">الرقي</span>
      </div>
      <div className={`w-full ${wide ? "max-w-md" : "max-w-sm"} rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-8`}>
        {children}
      </div>
    </main>
  );
}

export default AuthLayout;
