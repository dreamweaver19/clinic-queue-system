import "../styles/input.css";

function Input({ label, error, icon, className = "", ...props }) {
  return (
    <div className={`input-group ${error ? "input-error" : ""} ${className}`}>
      {icon && <span className="input-icon">{icon}</span>}
      <input className={`input-field ${icon ? "has-icon" : ""}`} placeholder=" " {...props} />
      {label && <label className="input-label">{label}</label>}
      {error && <span className="input-error-text">{error}</span>}
    </div>
  );
}

export default Input;
