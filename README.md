# গরু ছুটছে! 🐂

লালুকে নিয়ে বাজারের পাঁচটি সোনালি গেট পার হও। মালিক আর পাঁচজন ধাওয়াকারীর হাত থেকে বাঁচতে বাক্স ভাঙো আর খড়ের গাদা টপকে যাও।

## Step 07

Open Lalu-Chase.html in a WebGL 2 browser. All game assets are bundled for offline play. Use the joystick, sprint and jump buttons on a phone. Drag the view to rotate. On desktop use WASD, Shift, Space and Escape.

## Development

Use Node 22 and run `npm ci`, then `bash build`. The build combines main.js and template into Lalu-Chase.html. The runtime uses the procedural model in main.js. The separate assets/Lalu.glb is the earlier animated model for editing.

The optional Python Playwright smoke tests test.py, verify.py and chase_test.py expect Chromium at /tmp/chromium. Adjust executable_path for your local browser.

Turning sensitivity is pending laptop playtesting. Use F for a forward headbutt (3s), K for a rear kick (5s), H for a radial moo (10s) and R for an eight-second frenzy at full charge. Gates and crates grant 25% each, and each affected pursuer adds 12%. Run python power_test.py to check the abilities.
