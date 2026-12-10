import { Link } from "react-router-dom";
import logo from "../assets/al-ruqi-mark.jpg";
import { useIsLoggedIn } from "../utils/useIsLoggedIn.js";

function NotFound() {
  const loggedIn = useIsLoggedIn();
  const homeTo = loggedIn ? "/home" : "/";
  const homeLabel = loggedIn ? "العودة للرئيسية" : "العودة لتسجيل الدخول";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-base-200 px-4 py-8">
      <div className="flex items-center gap-3">
        <img
          src={logo}
          alt=""
          className="size-12 rounded-xl bg-logo-plate object-contain p-1"
        />
        <span className="text-2xl font-bold text-secondary">الرقي</span>
      </div>

      <div className="w-full max-w-sm rounded-box border border-base-300 bg-base-100 p-5 text-center shadow-sm sm:p-8">
        <p className="text-6xl font-bold text-primary">404</p>
        <h1 className="mt-3 text-xl font-bold text-secondary">
          الصفحة غير موجودة
        </h1>
        <p className="mt-2 text-sm text-base-content/70">
          عذراً، لم نتمكن من العثور على الصفحة التي تبحث عنها.
        </p>
        <Link to={homeTo} className="btn btn-primary mt-6 w-full">
          {homeLabel}
        </Link>
      </div>
    </main>
  );
}

export default NotFound;
