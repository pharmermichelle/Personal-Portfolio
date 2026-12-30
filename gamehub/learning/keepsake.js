export function keepsake(board, name, content) {
  const button = document.createElement("button");
  button.textContent = "Download " + name;
  button.onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([content], {
        type: name.endsWith(".html") ? "text/html" : "text/plain",
      }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  board.append(button);
}
