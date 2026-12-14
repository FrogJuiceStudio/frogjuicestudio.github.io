// Available cursors in this file:
// - "carton"       : original pink juice carton with frog face (less tilted, narrower base)
// - "strawberry"   : pink strawberry-juice cursor
// - "lotus"        : pink lotus flower with frog face
// - "pinkPointer"  : simple pink pointer arrow
// - "juicebox3d"   : 3D isometric pink juice box with centered straw
// - "greenPointer" : simple green pointer arrow
// - "newcursor"    : unsaved preview slot (overwrite freely)

window.JUICY_CURSORS = {

    // 1. Original pink juice carton (less tilted, narrower base)
    carton(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.lineJoin = "round";

        // Main box body (upright pink, tapered narrower at bottom)
        ctx.fillStyle = "#ff86b3";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.lineTo(8, -5);
        ctx.lineTo(6.5, 12);
        ctx.lineTo(-6.5, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Top folded flap (lighter pink, nearly flat)
        ctx.fillStyle = "#ff9ec4";
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.lineTo(-5, -9);
        ctx.lineTo(5, -9);
        ctx.lineTo(8, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Straw sticking out from center-right of top
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(2, -9);
        ctx.lineTo(2, -15);
        ctx.lineTo(6, -18);
        ctx.stroke();

        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(2, -9);
        ctx.lineTo(2, -15);
        ctx.lineTo(6, -18);
        ctx.stroke();

        // Little frog face on the carton
        ctx.fillStyle = "#00e67a";
        ctx.beginPath();
        ctx.arc(0, 4, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-1.5, 2.5, 1.1, 0, Math.PI * 2);
        ctx.arc(1.5, 2.5, 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#141414";
        ctx.beginPath();
        ctx.arc(-1.5, 2.5, 0.5, 0, Math.PI * 2);
        ctx.arc(1.5, 2.5, 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Tiny smile
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 4.5, 1.6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        ctx.restore();
    },

    // 2. Pink strawberry-juice cursor
    strawberry(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.lineJoin = "round";

        ctx.fillStyle = "#ff86b3";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.bezierCurveTo(8, -8, 10, 2, 0, 11);
        ctx.bezierCurveTo(-10, 2, -8, -8, 0, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ff9ec4";
        ctx.beginPath();
        ctx.ellipse(-3.5, 1, 2, 3.5, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#00e67a";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(-6, -11);
        ctx.lineTo(-2, -9);
        ctx.lineTo(-4, -14);
        ctx.lineTo(0, -10);
        ctx.lineTo(4, -14);
        ctx.lineTo(2, -9);
        ctx.lineTo(6, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#00e67a";
        ctx.beginPath();
        ctx.arc(-2.5, -11.5, 1.6, 0, Math.PI * 2);
        ctx.arc(2.5, -11.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-2.5, -11.5, 0.8, 0, Math.PI * 2);
        ctx.arc(2.5, -11.5, 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#141414";
        ctx.beginPath();
        ctx.arc(-2.5, -11.5, 0.4, 0, Math.PI * 2);
        ctx.arc(2.5, -11.5, 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        for (const [sx, sy] of [
            [-4, -2], [2, -3], [5, 1],
            [-2, 2], [1, 5], [-5, 5], [3, 8]
        ]) {
            ctx.beginPath();
            ctx.arc(sx, sy, 0.7, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    },

    // 3. Pink lotus flower cursor
    lotus(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.lineJoin = "round";

        ctx.fillStyle = "#ff9ec4";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(-12, 0, -8, -8);
        ctx.quadraticCurveTo(-4, -5, 0, 4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(12, 0, 8, -8);
        ctx.quadraticCurveTo(4, -5, 0, 4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.quadraticCurveTo(-3, -10, 0, -13);
        ctx.quadraticCurveTo(3, -10, 0, 3);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#ff86b3";

        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(-10, 6, -11, -2);
        ctx.quadraticCurveTo(-6, -2, 0, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(10, 6, 11, -2);
        ctx.quadraticCurveTo(6, -2, 0, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(-5, 0, 0, -6);
        ctx.quadraticCurveTo(5, 0, 0, 6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#00e67a";
        ctx.beginPath();
        ctx.arc(0, 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-1.3, 2, 0.9, 0, Math.PI * 2);
        ctx.arc(1.3, 2, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#141414";
        ctx.beginPath();
        ctx.arc(-1.3, 2, 0.4, 0, Math.PI * 2);
        ctx.arc(1.3, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 3.3, 1.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        ctx.restore();
    },

    // 4. Simple pink pointer arrow
    pinkPointer(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.lineJoin = "round";

        ctx.fillStyle = "#ff86b3";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(4.5, 12);
        ctx.lineTo(7.5, 18.5);
        ctx.lineTo(10.5, 17);
        ctx.lineTo(7.5, 10.5);
        ctx.lineTo(12.5, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ff9ec4";
        ctx.beginPath();
        ctx.moveTo(1.5, 2);
        ctx.lineTo(1.5, 12.5);
        ctx.lineTo(3.8, 10.5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    },

    // 5. 3D isometric pink juice box with centered straw
    juicebox3d(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.lineJoin = "round";

        const ink = "#141414";

        // Top face
        ctx.fillStyle = "#ff9ec4";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-9, -8);
        ctx.lineTo(2, -12);
        ctx.lineTo(9, -7);
        ctx.lineTo(-2, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Straw from center of top face
        const baseX = 0;
        const baseY = -7.5;

        ctx.fillStyle = "#141414";
        ctx.beginPath();
        ctx.ellipse(baseX, baseY, 2.2, 1.1, -0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(baseX + 2, baseY - 8);
        ctx.lineTo(baseX + 8, baseY - 11);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(baseX + 2, baseY - 8);
        ctx.lineTo(baseX + 8, baseY - 11);
        ctx.stroke();

        // Front-left face (main pink)
        ctx.fillStyle = "#ff86b3";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-9, -8);
        ctx.lineTo(-2, -3);
        ctx.lineTo(-2, 12);
        ctx.lineTo(-9, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Front-right face (darker pink for depth)
        ctx.fillStyle = "#f06fa0";
        ctx.beginPath();
        ctx.moveTo(-2, -3);
        ctx.lineTo(9, -7);
        ctx.lineTo(9, 8);
        ctx.lineTo(-2, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Subtle edge highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.beginPath();
        ctx.moveTo(-8, -6.5);
        ctx.lineTo(-6.5, -5.5);
        ctx.lineTo(-6.5, 8.5);
        ctx.lineTo(-8, 7.5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    },

    // 6. Simple green pointer arrow
    greenPointer(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.lineJoin = "round";

        ctx.fillStyle = "#00e67a";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(4.5, 12);
        ctx.lineTo(7.5, 18.5);
        ctx.lineTo(10.5, 17);
        ctx.lineTo(7.5, 10.5);
        ctx.lineTo(12.5, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#2ef28f";
        ctx.beginPath();
        ctx.moveTo(1.5, 2);
        ctx.lineTo(1.5, 12.5);
        ctx.lineTo(3.8, 10.5);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    },

    // 7. Preview slot for new unsaved cursors
    newcursor(ctx, x, y, scale = 1) {
        // Empty placeholder — overwritten when testing new designs
    }
};