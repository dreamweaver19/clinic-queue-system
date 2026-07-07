import "../styles/button.css";

function Button({ children, text, variant = "primary", size = "md", loading = false, icon, fullWidth = false, className = "", ...props }) {
  return (
    <button
      className={`btn btn-${variant} btn-${size} ${fullWidth ? "btn-full" : ""} ${loading ? "btn-loading" : ""} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <span className="btn-spinner" />}
      {!loading && icon && <span className="btn-icon">{icon}</span>}
      {text || children}
    </button>
  );
}

export default Button;
