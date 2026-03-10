function Button({ text, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "10px",
        width: "270px",
        background: "#1976d2",
        color: "white",
        border: "none",
        cursor: "pointer"
      }}
    >
      {text}
    </button>
  );
}

export default Button;
