const icons = new Map([
  ["github", "fa-brands fa-github"],
  ["flickr", "fa-brands fa-flickr"],
  ["youtube", "fa-brands fa-youtube"],
  ["twitter", "fa-brands fa-twitter"]
]);

module.exports = {
  socialIcon(network) {
    const name = typeof network === "string" ? network.trim().toLowerCase() : "";
    return icons.get(name) || "fas fa-link";
  }
};
