module.exports = {
  socialIcon(network) {
    const name = typeof network === "string" ? network.trim().toLowerCase() : "";
    return name ? `fa-brands fa-${name}` : "fas fa-link";
  }
};
