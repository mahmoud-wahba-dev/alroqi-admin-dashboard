// src/components/ui/Toaster.jsx
//
// Wraps react-hot-toast's <Toaster> with brand colours.
//
// WHY CSS VARIABLES:
//   The style object uses var(--color-*) tokens defined in index.css.
//   This means the toast automatically switches colours when the user
//   toggles between light and dark themes — no duplicate config needed.
//
// HOW TO USE:
//   Mount <Toaster /> once at the app root (App.jsx).
//   Then anywhere in the app:
//     import toast from "react-hot-toast";
//     toast.success("مرحباً بك!");
//     toast.error("بيانات خاطئة");

import { Toaster as HotToaster } from "react-hot-toast";

function Toaster() {
  return (
    <HotToaster
      position="top-center"
      toastOptions={{
        duration: 4000,

        // Base style — reads the brand palette from CSS variables
        style: {
          background: "var(--color-base-200)",
          color: "var(--color-base-content)",
          border: "1px solid var(--color-base-300)",
          borderRadius: "var(--radius-box)",
          fontFamily: "inherit", // uses the app's Cairo/Tajawal font stack
        },

        // Success icon — brand orange
        success: {
          iconTheme: {
            primary: "var(--color-primary)",
            secondary: "var(--color-base-100)",
          },
        },

        // Error icon — brand error red
        error: {
          iconTheme: {
            primary: "var(--color-error)",
            secondary: "var(--color-base-100)",
          },
        },
      }}
    />
  );
}

export default Toaster;
