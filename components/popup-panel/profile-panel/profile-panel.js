import { popupPanel } from "popup-panel";

const panel = document.createElement("popup-panel");
panel.setAttribute("title", "Profile");
panel.setAttribute("meta", "");
panel.setAttribute("src", new URL("./profile-panel.html", import.meta.url).href);
document.body.appendChild(panel);

popupPanel.register("profile", panel);
