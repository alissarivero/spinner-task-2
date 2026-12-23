
const exp = (function() {


    var p = {};


   /*
    *
    *   INSTRUCTIONS
    *
    */

    const html = {
        intro: [
            `<div class='parent'>
                <p><strong>Welcome to Spin the Wheel!</strong></p>
                <p>You're going to spin prize wheels!</p>
            </div>`,

            `<div class='parent'>
                <p>You will spin each wheel at least <strong>4 times</strong>.</p>
                <p>After each wheel, you'll say how fun it was, how much you liked it, and how focused you were.</p>
            </div>`,
        ],
    };

    p.consent = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `
          <div class="parent consent-link-page">
            <p><strong>Consent form</strong></p>
            <p>Please read and complete the consent form before you continue.</p>
            <p><a href="https://duke.qualtrics.com/jfe/form/SV_bBNOJ6f6SgsX0Gi" target="_blank" rel="noopener noreferrer">Open the consent form</a></p>
          </div>
        `,
        choices: ["I have completed the consent form"],
        data: { phase: "consent" },
    };

    p.home = {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `
          <div class="home-entry">
            <p class="home-entry-title"><strong>Spin the Wheel</strong></p>
            <ul class="home-entry-zoom">
              <li>Turn <strong>off your Zoom camera</strong> so this page can use the webcam.</li>
              <li>Share <strong>this browser window</strong> in Zoom (include computer sound if asked).</li>
              <li>Keep this window selected. Space bar mutes Zoom if you click back to the Zoom app.</li>
            </ul>
            <label class="home-entry-label" for="home-participant-id">Participant number</label>
            <input id="home-participant-id" class="home-entry-input" type="text" autocomplete="off" />
            <p class="home-entry-label home-entry-age-label">Participant</p>
            <div class="home-entry-age" role="radiogroup" aria-label="Participant">
              <label class="home-entry-age-option">
                <input type="radio" name="home-age-group" value="child" />
                Child
              </label>
              <label class="home-entry-age-option">
                <input type="radio" name="home-age-group" value="adult" />
                Adult
              </label>
            </div>
            <p id="home-error" class="home-entry-error" hidden>Please enter a participant number and choose Child or Adult.</p>
            <div class="home-entry-actions">
              <button type="button" id="home-start" class="jspsych-btn">Start</button>
              <button type="button" id="home-test" class="jspsych-btn home-entry-test">Skip to wheels (test)</button>
            </div>
          </div>
        `,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase: "home" },
        on_load: function() {
            const input = document.getElementById("home-participant-id");
            const err = document.getElementById("home-error");
            const startBtn = document.getElementById("home-start");
            const testBtn = document.getElementById("home-test");
            if (!input || !startBtn || !testBtn) return;

            // the shortcut skips consent, camera setup, and training — only show
            // it to experimenters who open the page with ?test=1
            const showTest = new URLSearchParams(window.location.search).get("test") === "1";
            testBtn.hidden = !showTest;

            const selectedAgeGroup = () => {
                const chosen = document.querySelector('input[name="home-age-group"]:checked');
                return chosen ? chosen.value : "";
            };

            const finish = (mode, id) => {
                const group = selectedAgeGroup();
                if (!id || !group) {
                    if (err) err.hidden = false;
                    if (!id) input.focus();
                    return;
                }
                keepStudyFullscreen();
                runMode = mode;
                ageGroup = group;
                setSubject(id);
                installStudyFocusGuard();
                jsPsych.finishTrial({
                    phase: "home",
                    run_mode: mode,
                    subject: id,
                    age_group: group,
                });
            };

            startBtn.addEventListener("click", () => {
                finish("full", (input.value || "").trim());
            });

            testBtn.addEventListener("click", () => {
                finish("test", "test");
            });

            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    startBtn.click();
                }
            });

            input.focus();
        },
    };

    p.soundCheck = {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `
          <div class="parent">
            <p><strong>Check your sound</strong></p>
            <p>Turn your sound on, then play the test sound. You should hear a bubble.</p>
            <p>Please keep your sound on for the rest of the study.</p>
            <p><button type="button" id="sound-check-play" class="jspsych-btn">Play sound</button></p>
            <p><button type="button" id="sound-check-continue" class="jspsych-btn">I can hear it</button></p>
          </div>
        `,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase: "sound_check" },
        on_load: function() {
            const playBtn = document.getElementById("sound-check-play");
            const continueBtn = document.getElementById("sound-check-continue");
            if (playBtn) playBtn.addEventListener("click", () => playSplashSound());
            if (continueBtn) {
                continueBtn.addEventListener("click", () => {
                    jsPsych.finishTrial({ phase: "sound_check" });
                });
            }
        },
    };

    p.cameraInstructions = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `
          <div class='parent'>
            <p>This study uses your webcam to track where you look on the screen.</p>
            <p>If you are on Zoom, turn <strong>off your Zoom camera</strong> first.</p>
            <p>On the next screen, please allow camera access when the browser asks.</p>
          </div>
          <div class="eye-bypass">
            <button type="button" id="eye-bypass-open" class="jspsych-btn eye-bypass-open">Bypass eye-tracking</button>
            <div id="eye-bypass-panel" class="eye-bypass-panel" hidden>
              <input id="eye-bypass-password" type="password" autocomplete="off" placeholder="Password" />
              <button type="button" id="eye-bypass-submit" class="jspsych-btn">Continue</button>
              <p id="eye-bypass-error" class="eye-bypass-error" hidden>Incorrect password.</p>
            </div>
          </div>
        `,
        choices: ["Got it"],
        data: { phase: "eyetracking_camera_instructions" },
        on_load: function() {
            const openBtn = document.getElementById("eye-bypass-open");
            const panel = document.getElementById("eye-bypass-panel");
            const input = document.getElementById("eye-bypass-password");
            const submit = document.getElementById("eye-bypass-submit");
            const error = document.getElementById("eye-bypass-error");
            const tryBypass = () => {
                if ((input && input.value || "").trim() === "809809") {
                    skipEyeTracking = true;
                    jsPsych.finishTrial({
                        phase: "eyetracking_camera_instructions",
                        eye_tracking: "bypassed",
                    });
                } else if (error) {
                    error.hidden = false;
                }
            };
            if (openBtn && panel) {
                openBtn.addEventListener("click", () => {
                    panel.hidden = false;
                    openBtn.hidden = true;
                    if (input) input.focus();
                });
            }
            if (submit) submit.addEventListener("click", tryBypass);
            if (input) {
                input.addEventListener("keydown", (e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        tryBypass();
                    }
                });
            }
        },
    };

    p.initCamera = {
        type: jsPsychWebgazerInitCamera,
        instructions: `
            <p>Wait up to 30 seconds for your video to appear on the page.</p>
            <p>Position your head so that the webcam has a good view of your eyes.</p>
            <p>Center your face in the box and look directly towards the camera.</p>
            <p>It is important that you try and keep your head reasonably still throughout the experiment, so please take a moment to adjust your setup to be comfortable.</p>
            <p>When your face is centered in the box and the box is green, you can click to continue.</p>
        `,
        data: { phase: "eyetracking_init_camera" },
        on_finish: function() {
            if (window.SpinnerIris) window.SpinnerIris.init();
        },
    };

    p.calibrationInstructions = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `
          <div class='parent'>
            <p>Now you'll calibrate the eye tracker so the software can use the image of your eyes to predict where you are looking.</p>
            <p>Cute animals will pop up around the screen. Look right at each animal and click on it!</p>
          </div>
        `,
        choices: ["Got it"],
        data: { phase: "eyetracking_calibration_instructions" },
    };

    let stopAnimalCalibration = null;
    let stopValidationEmojis = null;

    p.calibration = {
        type: jsPsychWebgazerCalibrate,
        calibration_points: [
            [10, 10], [50, 10], [90, 10],
            [10, 50], [50, 50], [90, 50],
            [10, 90], [50, 90], [90, 90],
        ],
        repetitions_per_point: 1,
        randomize_calibration_order: true,
        data: { phase: "eyetracking_calibration" },
        on_load: function() {
            stopAnimalCalibration = startAnimalCalibration();
        },
        on_finish: function() {
            if (stopAnimalCalibration) stopAnimalCalibration();
            stopAnimalCalibration = null;
        },
    };

    // Accuracy check on the frozen gaze model, once after calibration.
    const makeValidationInstructions = (phase) => ({
        type: jsPsychHtmlButtonResponse,
        stimulus: `
          <div class='parent'>
            <p>Now some pictures will appear on the screen, one at a time.</p>
            <p>Look right at each picture until it goes away. You don't need to click!</p>
          </div>
        `,
        choices: ["Ready"],
        data: { phase },
    });

    const makeValidation = (phase) => ({
        type: jsPsychWebgazerValidate,
        validation_points: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
        roi_radius: 150,
        point_size: 30,
        time_to_saccade: 1000,
        validation_duration: 2000,
        show_validation_data: false,
        data: { phase },
        on_load: function() {
            stopValidationEmojis = startValidationEmojis();
        },
        on_finish: function(data) {
            if (stopValidationEmojis) stopValidationEmojis();
            stopValidationEmojis = null;
            if (jsPsych.extensions.webgazer) jsPsych.extensions.webgazer.stopMouseCalibration();
            Object.assign(data, summarizeValidation(data.raw_gaze, 150));
            data.raw_gaze = null;
        },
    });

    p.validationPreInstructions = makeValidationInstructions("eyetracking_validation_pre_instructions");
    p.validationPre = makeValidation("eyetracking_validation_pre");

    p.calibrationDone = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `
          <div class='parent'>
            <p>Great job finding all the animals! We're done with calibration.</p>
            <p>Please keep your head reasonably still for the rest of the study.</p>
          </div>
        `,
        choices: ["OK"],
        data: { phase: "eyetracking_calibration_done" },
        on_load: function() {
            document.body.classList.add("webgazer-hidden");
            if (jsPsych.extensions.webgazer) {
                jsPsych.extensions.webgazer.hideVideo();
                jsPsych.extensions.webgazer.hidePredictions();
                // freeze the model: clicks and mouse moves would otherwise keep retraining it
                jsPsych.extensions.webgazer.stopMouseCalibration();
            }
        },
    };

    p.sessionCode = {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `
          <div class="parent">
            <p><strong>Session code</strong></p>
            <label class="home-entry-label" for="session-code">Enter the session code</label>
            <input id="session-code" class="home-entry-input" type="text" autocomplete="off" />
            <p id="session-code-error" class="home-entry-error" hidden>Please enter a session code.</p>
            <div class="home-entry-actions">
              <button type="button" id="session-code-continue" class="jspsych-btn">Continue</button>
            </div>
          </div>
        `,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase: "session_code" },
        on_load: function() {
            const input = document.getElementById("session-code");
            const err = document.getElementById("session-code-error");
            const btn = document.getElementById("session-code-continue");
            if (!input || !btn) return;
            const finish = () => {
                const code = (input.value || "").trim();
                if (!code) {
                    if (err) err.hidden = false;
                    input.focus();
                    return;
                }
                jsPsych.data.addProperties({ session_code: code });
                jsPsych.finishTrial({ phase: "session_code", session_code: code });
            };
            btn.addEventListener("click", finish);
            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    finish();
                }
            });
            input.focus();
        },
    };

    // left → right: 1 = Really Not Fun … 5 = Really Fun
    const funLabels = [
        "Really Not Fun",
        "Not Fun",
        "Okay",
        "Fun",
        "Really Fun",
    ];

    const funThumbButtons = funLabels.map((label, i) =>
        `<button class="jspsych-btn liking-thumb-btn" type="button">` +
        `<span class="liking-thumb-icon liking-thumb-${i}" aria-hidden="true"></span>` +
        `<span class="liking-thumb-label">${label}</span>` +
        `</button>`
    );

    // left → right: 1 = Really Don't Like … 5 = Really Like
    const likingLabels = [
        "Really Don't Like",
        "Don't Like",
        "Okay",
        "Like",
        "Really Like",
    ];

    const likingFaceButtons = likingLabels.map((label, i) =>
        `<button class="jspsych-btn happiness-face-btn" type="button">` +
        `<span class="happiness-face-icon happiness-face-${i}" aria-hidden="true"></span>` +
        `<span class="happiness-face-label">${label}</span>` +
        `</button>`
    );

    // left → right: 1 = Really Not Focused … 5 = Really Focused
    const focusLabels = [
        "Really Not Focused",
        "Not Focused",
        "Sort of Focused",
        "Focused",
        "Really Focused",
    ];

    const focusBrainButtons = focusLabels.map((label, i) =>
        `<button class="jspsych-btn focus-brain-btn" type="button">` +
        `<span class="focus-brain-icon focus-brain-${i}" aria-hidden="true"></span>` +
        `<span class="focus-brain-label">${label}</span>` +
        `</button>`
    );

    // fullscreen embedded video that auto-advances when finished
    const makeFullscreenVideo = (src, phase, elementId) => ({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `<div class="intro-video-stage">
            <video id="${elementId}" class="intro-video-fullscreen" src="${src}" playsinline></video>
            <button type="button" id="${elementId}-start" class="intro-video-start">Start</button>
        </div>`,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase },
        on_load: function() {
            const video = document.getElementById(elementId);
            const startBtn = document.getElementById(`${elementId}-start`);
            if (!video) return;

            let finished = false;
            const endVideo = () => {
                if (finished) return;
                finished = true;
                jsPsych.finishTrial({ phase });
            };

            const beginPlayback = () => {
                if (startBtn) startBtn.style.display = "none";
                const playPromise = video.play();
                if (playPromise && typeof playPromise.catch === "function") {
                    playPromise.catch(() => {
                        if (startBtn) startBtn.style.display = "block";
                    });
                }
            };

            video.addEventListener("ended", endVideo);
            video.addEventListener("timeupdate", () => {
                if (video.currentTime >= 3.75) endVideo();
            });
            if (startBtn) {
                startBtn.addEventListener("click", beginPlayback);
            }

            const attempt = video.play();
            if (attempt && typeof attempt.then === "function") {
                attempt.then(() => {
                    if (startBtn) startBtn.style.display = "none";
                }).catch(() => {
                    if (startBtn) startBtn.style.display = "block";
                });
            } else if (startBtn) {
                startBtn.style.display = "block";
            }
        },
        post_trial_gap: 0,
    });

    p.introVideo = makeFullscreenVideo("./img/intro.mp4", "intro_video", "intro-video");
    p.wheelVideo = makeFullscreenVideo("./img/new%20wheel.mp4", "wheel_video", "wheel-video");
    p.outroVideo = makeFullscreenVideo("./img/great%20job%20outro.mp4", "outro_video", "outro-video");

    // still first-frame backdrop + instruction text + Start button (like intro gate)
    const makeBackdropTransition = (message, phase) => {
        const videoId = `transition-bg-${phase}`;
        const btnId = `transition-btn-${phase}`;
        return {
            type: jsPsychHtmlKeyboardResponse,
            stimulus: `<div class="intro-video-stage">
                <video id="${videoId}" class="intro-video-fullscreen" src="./img/intro.mp4" muted playsinline preload="auto"></video>
                <div class="transition-overlay" aria-hidden="true"></div>
                <div class="transition-panel">
                    <p class="transition-message">${message}</p>
                    <button type="button" id="${btnId}" class="intro-video-start transition-btn">Start</button>
                </div>
            </div>`,
            choices: "NO_KEYS",
            response_ends_trial: false,
            data: { phase },
            on_load: function() {
                const video = document.getElementById(videoId);
                const btn = document.getElementById(btnId);

                // show first frame only — do not play the video
                if (video) {
                    video.muted = true;
                    video.pause();
                    const showFrame = () => {
                        try {
                            video.currentTime = 0.1;
                        } catch (_) {}
                    };
                    if (video.readyState >= 1) {
                        showFrame();
                    } else {
                        video.addEventListener("loadedmetadata", showFrame, { once: true });
                    }
                }

                if (btn) {
                    btn.style.display = "block";
                    btn.addEventListener("click", () => {
                        jsPsych.finishTrial({ phase });
                    });
                }
            },
            post_trial_gap: 0,
        };
    };

    p.spinLearnTransition = makeBackdropTransition(
        "Now, you'll learn how to spin a wheel",
        "transition_spin_learn"
    );
    p.playGameTransition = makeBackdropTransition(
        "Great, now it's time to play the game!",
        "transition_play_game"
    );
    p.facesTransition = makeBackdropTransition(
        "You will see spinners with fish on them. More fish is better!",
        "transition_faces"
    );
    p.chooseTransition = makeBackdropTransition(
        "Now, you get to choose a wheel to spin 3 more times",
        "transition_choose"
    );

    // teach thumbs scale + two confirmed practice questions
    const funConfirmPhrase = (label, topic) => {
        switch (label) {
            case "Really Fun":
                return `You think ${topic} is really fun`;
            case "Fun":
                return `You think ${topic} is fun`;
            case "Okay":
                return `You think ${topic} is okay`;
            case "Not Fun":
                return `You think ${topic} is not fun`;
            case "Really Not Fun":
                return `You think ${topic} is really not fun`;
            default:
                return `You chose: ${label}`;
        }
    };

    const likingConfirmPhrase = (label) => {
        switch (label) {
            case "Really Don't Like":
                return "You really don't like it";
            case "Don't Like":
                return "You don't like it";
            case "Okay":
                return "You think it is okay";
            case "Like":
                return "You like it";
            case "Really Like":
                return "You really like it";
            default:
                return `You chose: ${label}`;
        }
    };

    const focusConfirmPhrase = (label) => {
        switch (label) {
            case "Really Not Focused":
                return "You are really not focused";
            case "Not Focused":
                return "You are not focused";
            case "Sort of Focused":
                return "You are sort of focused";
            case "Focused":
                return "You are focused";
            case "Really Focused":
                return "You are really focused";
            default:
                return `You chose: ${label}`;
        }
    };

    const makeThumbsCheck = (questionId, prompt, topic) => {
        let pendingChoice = null;
        let confirmed = false;

        const select = {
            type: jsPsychHtmlButtonResponse,
            stimulus: `<div class="parent liking-prompt">
                <p><strong>${prompt}</strong></p>
            </div>`,
            choices: funLabels.slice(),
            button_html: funThumbButtons.slice(),
            margin_vertical: "8px",
            margin_horizontal: "10px",
            data: { phase: "thumbs_training", thumbs_training_q: questionId },
            on_load: function() {
                confirmed = false;
                const group = document.getElementById("jspsych-html-button-response-btngroup");
                if (group) group.classList.add("liking-thumb-row");
            },
            on_finish: function(data) {
                pendingChoice = data.response;
                data.fun = data.response + 1; // 1 = Really Not Fun … 5 = Really Fun
                data.fun_label = funLabels[data.response];
            },
            post_trial_gap: 300,
        };

        const confirm = {
            type: jsPsychHtmlButtonResponse,
            stimulus: function() {
                const label = funLabels[pendingChoice] || "";
                const phrase = funConfirmPhrase(label, topic);
                const colorClass = `thumbs-confirm-picked-${pendingChoice}`;
                return `<div class="parent thumbs-confirm">
                    <div class="thumbs-confirm-picked ${colorClass}">${phrase}</div>
                    <p>Is that right?</p>
                </div>`;
            },
            choices: ["Yes", "Choose Again"],
            button_html: [
                `<button class="jspsych-btn thumbs-confirm-choice" type="button">%choice%</button>`,
                `<button class="jspsych-btn thumbs-confirm-choice" type="button">%choice%</button>`,
            ],
            data: { phase: "thumbs_training_confirm", thumbs_training_q: questionId },
            on_finish: function(data) {
                confirmed = data.response === 0;
                data.confirmed = confirmed;
                data.fun = pendingChoice + 1;
                data.fun_label = funLabels[pendingChoice];
            },
            post_trial_gap: 300,
        };

        return {
            timeline: [select, confirm],
            loop_function: function() {
                return !confirmed;
            },
        };
    };

    const makeScaleCheck = ({
        questionId,
        prompt,
        labels,
        buttons,
        rowClass,
        phase,
        confirmPhase,
        questionField,
        valueField,
        labelField,
        confirmPhrase,
    }) => {
        let pendingChoice = null;
        let confirmed = false;

        const select = {
            type: jsPsychHtmlButtonResponse,
            stimulus: `<div class="parent liking-prompt">
                <p><strong>${prompt}</strong></p>
            </div>`,
            choices: labels.slice(),
            button_html: buttons.slice(),
            margin_vertical: "8px",
            margin_horizontal: "10px",
            data: { phase, [questionField]: questionId },
            on_load: function() {
                confirmed = false;
                const group = document.getElementById("jspsych-html-button-response-btngroup");
                if (group) group.classList.add(rowClass);
            },
            on_finish: function(data) {
                pendingChoice = data.response;
                data[valueField] = data.response + 1;
                data[labelField] = labels[data.response];
            },
            post_trial_gap: 300,
        };

        const confirm = {
            type: jsPsychHtmlButtonResponse,
            stimulus: function() {
                const label = labels[pendingChoice] || "";
                const phrase = confirmPhrase(label);
                const colorClass = `thumbs-confirm-picked-${pendingChoice}`;
                return `<div class="parent thumbs-confirm">
                    <div class="thumbs-confirm-picked ${colorClass}">${phrase}</div>
                    <p>Is that right?</p>
                </div>`;
            },
            choices: ["Yes", "Choose Again"],
            button_html: [
                `<button class="jspsych-btn thumbs-confirm-choice" type="button">%choice%</button>`,
                `<button class="jspsych-btn thumbs-confirm-choice" type="button">%choice%</button>`,
            ],
            data: { phase: confirmPhase, [questionField]: questionId },
            on_finish: function(data) {
                confirmed = data.response === 0;
                data.confirmed = confirmed;
                data[valueField] = pendingChoice + 1;
                data[labelField] = labels[pendingChoice];
            },
            post_trial_gap: 300,
        };

        return {
            timeline: [select, confirm],
            loop_function: function() {
                return !confirmed;
            },
        };
    };

    const makeLikingCheck = (questionId, prompt) => makeScaleCheck({
        questionId,
        prompt,
        labels: likingLabels,
        buttons: likingFaceButtons,
        rowClass: "happiness-face-row",
        phase: "liking_training",
        confirmPhase: "liking_training_confirm",
        questionField: "liking_training_q",
        valueField: "liking",
        labelField: "liking_label",
        confirmPhrase: likingConfirmPhrase,
    });

    const makeFocusCheck = (questionId, prompt) => makeScaleCheck({
        questionId,
        prompt,
        labels: focusLabels,
        buttons: focusBrainButtons,
        rowClass: "focus-brain-row",
        phase: "focus_training",
        confirmPhase: "focus_training_confirm",
        questionField: "focus_training_q",
        valueField: "focus",
        labelField: "focus_label",
        confirmPhrase: focusConfirmPhrase,
    });

    // Objective "which face is better?" check: feedback + retry until correct
    const makeCompareCheck = ({
        question,
        left,
        right,
        choices,
        buttonHtml,
        dataExtra = {},
        feedbackPhase,
        onLoad,
        scoreChosen,
        prompt = "Which face is better?",
        showQuestionNumber = true,
    }) => {
        let lastCorrect = false;
        let attempt = 0;

        const compare = {
            type: jsPsychHtmlButtonResponse,
            stimulus: `<div class='parent face-compare train-prompt'>
                <p><strong>${showQuestionNumber ? `Question ${question}: ${prompt}` : prompt}</strong></p>
            </div>`,
            choices,
            button_html: buttonHtml,
            margin_horizontal: "48px",
            data: {
                training_question: question,
                left_face: left,
                right_face: right,
                ...dataExtra,
            },
            on_load: function() {
                lastCorrect = false;
                if (typeof onLoad === "function") onLoad();
            },
            on_finish: (data) => {
                attempt += 1;
                const scored = scoreChosen(data.response);
                data.chosen_face = scored.chosen_face;
                data.correct = scored.correct;
                data.attempt = attempt;
                lastCorrect = scored.correct;
            },
            post_trial_gap: 300,
        };

        const feedback = {
            type: jsPsychHtmlButtonResponse,
            stimulus: function() {
                const msg = lastCorrect
                    ? "Correct!"
                    : "That's not quite right. Try again!";
                return `<div class="parent face-compare">
                    <p><strong>${msg}</strong></p>
                </div>`;
            },
            choices: ["Continue"],
            data: {
                training_question: question,
                ...dataExtra,
            },
            on_finish: (data) => {
                data.phase = feedbackPhase;
                data.correct = lastCorrect;
                data.attempt = attempt;
            },
            post_trial_gap: 300,
        };

        return {
            timeline: [compare, feedback],
            loop_function: function() {
                return !lastCorrect;
            },
        };
    };

    const makeScaleTeach = ({ labels, buttonsHtml, rowClass, phase, onRevealItem }) => ({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `<div class="parent liking-prompt thumbs-teach-prompt"></div>
            <div id="scale-teach-group" class="${rowClass} thumbs-teach-mode scale-teach-group">
                ${buttonsHtml.map((html, i) =>
                    `<div class="jspsych-html-button-response-button scale-teach-slot" data-teach-idx="${i}">${html}</div>`
                ).join("")}
            </div>
            <div class="scale-teach-next-wrap">
                <button type="button" id="scale-teach-next" class="jspsych-btn thumbs-teach-next-btn">Next</button>
            </div>`,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase },
        on_load: function() {
            let revealed = 0;
            const n = labels.length;
            const group = document.getElementById("scale-teach-group");
            const nextBtn = document.getElementById("scale-teach-next");
            if (!group || !nextBtn) return;

            const applyReveal = () => {
                for (let j = 0; j < n; j++) {
                    const slot = group.querySelector(`[data-teach-idx="${j}"]`);
                    if (!slot) continue;
                    if (j > revealed) slot.classList.add("thumbs-teach-hidden");
                    else slot.classList.remove("thumbs-teach-hidden");
                }
                nextBtn.textContent = revealed >= n - 1 ? "Continue" : "Next";
                if (typeof onRevealItem === "function") onRevealItem(revealed);
            };

            applyReveal();

            nextBtn.addEventListener("click", () => {
                if (revealed >= n - 1) {
                    jsPsych.finishTrial({ phase, advanced: true, n_revealed: n });
                    return;
                }
                revealed += 1;
                applyReveal();
            });
        },
        post_trial_gap: 300,
    });

    // early faces training (scale used for the liking DV)
    const likingCompareItems = [
        { left: 4, right: 1, question: 1 }, // Really Like vs Don't Like
        { left: 0, right: 2, question: 2 }, // Really Don't Like vs Okay
    ];

    p.likingTraining = {
        timeline: [
            {
                type: jsPsychHtmlButtonResponse,
                stimulus: `<div class="parent">
                    <p><strong>First, I want to show you these faces.</strong></p>
                    <p>You can use these faces to tell me how much you like something.</p>
                </div>`,
                choices: ["Continue"],
                data: { phase: "liking_training_intro" },
                post_trial_gap: 400,
            },
            makeScaleTeach({
                labels: likingLabels,
                buttonsHtml: likingFaceButtons,
                rowClass: "happiness-face-row",
                phase: "liking_training_scale",
            }),
            ...likingCompareItems.map((q) => makeCompareCheck({
                question: q.question,
                left: q.left + 1,
                right: q.right + 1,
                choices: [likingLabels[q.left], likingLabels[q.right]],
                buttonHtml: [
                    likingFaceButtons[q.left],
                    likingFaceButtons[q.right],
                ],
                prompt: "Which face shows more liking?",
                dataExtra: { phase: "liking_training_compare" },
                feedbackPhase: "liking_training_compare_feedback",
                onLoad: function() {
                    const group = document.getElementById("jspsych-html-button-response-btngroup");
                    if (group) group.classList.add("happiness-face-row");
                },
                scoreChosen: (response) => {
                    const chosenIdx = [q.left, q.right][response];
                    return {
                        chosen_face: chosenIdx + 1,
                        correct: chosenIdx === Math.max(q.left, q.right),
                    };
                },
            })),
            makeLikingCheck("how_much_like_now", "Can you tell me how much you like this game so far?"),
        ],
    };

    p.thumbsTraining = {
        timeline: [
            {
                type: jsPsychHtmlButtonResponse,
                stimulus: `<div class="parent">
                    <p><strong>Great! Now I want to show you these thumbs.</strong></p>
                    <p>You can use them to tell how fun something is.</p>
                </div>`,
                choices: ["Continue"],
                data: { phase: "thumbs_training_intro" },
                post_trial_gap: 400,
            },
            makeScaleTeach({
                labels: funLabels,
                buttonsHtml: funThumbButtons,
                rowClass: "liking-thumb-row",
                phase: "thumbs_training_scale",
            }),
            makeThumbsCheck("ice_cream", "How fun is ice cream?", "ice cream"),
            makeThumbsCheck("ice_cream_dirt", "How fun is ice cream with dirt on it?", "ice cream with dirt on it"),
        ],
    };

    const focusCompareItems = [
        { left: 4, right: 1, question: 1 }, // Really Focused vs Not Focused
        { left: 0, right: 2, question: 2 }, // Really Not Focused vs Sort of Focused
    ];

    p.focusTraining = {
        timeline: [
            {
                type: jsPsychHtmlButtonResponse,
                stimulus: `<div class="parent">
                    <p><strong>Now I want to show you these brains.</strong></p>
                    <p>You can use them to tell me how focused you are.</p>
                    <p>Focus means you are paying a lot of attention to one thing at a time and you aren't getting distracted.</p>
                    <p><img src="./img/focus_person.png" alt="" class="focus-person-img" /></p>
                </div>`,
                choices: ["Continue"],
                data: { phase: "focus_training_intro" },
                post_trial_gap: 400,
            },
            makeScaleTeach({
                labels: focusLabels,
                buttonsHtml: focusBrainButtons,
                rowClass: "focus-brain-row",
                phase: "focus_training_scale",
            }),
            ...focusCompareItems.map((q) => makeCompareCheck({
                question: q.question,
                left: q.left + 1,
                right: q.right + 1,
                choices: [focusLabels[q.left], focusLabels[q.right]],
                buttonHtml: [
                    focusBrainButtons[q.left],
                    focusBrainButtons[q.right],
                ],
                prompt: "Which shows more focus?",
                dataExtra: { phase: "focus_training_compare" },
                feedbackPhase: "focus_training_compare_feedback",
                onLoad: function() {
                    const group = document.getElementById("jspsych-html-button-response-btngroup");
                    if (group) group.classList.add("focus-brain-row");
                },
                scoreChosen: (response) => {
                    const chosenIdx = [q.left, q.right][response];
                    return {
                        chosen_face: chosenIdx + 1,
                        correct: chosenIdx === Math.max(q.left, q.right),
                    };
                },
            })),
            makeFocusCheck("how_focused_now", "Can you tell me how focused you are right now?"),
        ],
    };

    p.intro = {
        type: jsPsychInstructions,
        pages: html.intro,
        show_clickable_nav: true,
        post_trial_gap: 500,
    };

    const fishGroupHtml = (count, iconClass) =>
        `<span class="prize-fish-group prize-fish-group-${count}">` +
        Array.from({ length: count }, () =>
            `<img src="./img/goldfish.png" alt="" class="${iconClass}" />`
        ).join("") +
        `</span>`;

    const faceTrainingItems = [
        { value: 1, label: "1 fish" },
        { value: 2, label: "2 fish" },
        { value: 3, label: "3 fish" },
        { value: 4, label: "4 fish" },
        { value: 5, label: "5 fish" },
    ];

    const prizeFaceButtons = faceTrainingItems.map((item) =>
        `<button class="jspsych-btn prize-face-btn" type="button">` +
        fishGroupHtml(item.value, "prize-fish-icon") +
        `<span class="prize-face-label">${item.label}</span>` +
        `</button>`
    );

    p.faceTraining = makeScaleTeach({
        labels: faceTrainingItems.map((f) => f.label),
        buttonsHtml: prizeFaceButtons,
        rowClass: "prize-face-row prize-fish-row",
        phase: "prize_face_training",
    });

    const faceCompareItems = [
        { left: 5, right: 2, question: 1 },
        { left: 1, right: 3, question: 2 },
        { left: 4, right: 5, question: 3 },
    ];

    p.faceCompare = {
        timeline: faceCompareItems.map((q) => makeCompareCheck({
            question: q.question,
            left: q.left,
            right: q.right,
            choices: [String(q.left), String(q.right)],
            buttonHtml: [
                `<button class="jspsych-btn face-choice-btn">
                    <span class="fish-choice-group">${fishGroupHtml(q.left, "prize-fish-icon")}</span>
                </button>`,
                `<button class="jspsych-btn face-choice-btn">
                    <span class="fish-choice-group">${fishGroupHtml(q.right, "prize-fish-icon")}</span>
                </button>`,
            ],
            dataExtra: { phase: "prize_face_compare" },
            feedbackPhase: "prize_face_compare_feedback",
            prompt: "Which has more fish?",
            scoreChosen: (response) => {
                const chosen = [q.left, q.right][response];
                return {
                    chosen_face: chosen,
                    correct: chosen === Math.max(q.left, q.right),
                };
            },
        })),
    };

    // practice: hold space on black/white alternating wheel
    const blankSectors = [
        { value: 0, color: "#000000", face: null },
        { value: 0, color: "#ffffff", face: null },
        { value: 0, color: "#000000", face: null },
        { value: 0, color: "#ffffff", face: null },
    ];

    p.spinPractice = {
        type: jsPsychCanvasButtonResponse,
        stimulus: function(c, spinnerData) {
            createSpinner(c, spinnerData, 0, blankSectors, "practice", null);
        },
        canvas_size: [500, 500],
        min_spins: 1,
        max_spins: 1,
        show_score_board: false,
        prompt_position: "above",
        score: 0,
        prompt: `<div class="spin-practice-prompt"><p>Click this window, then press and hold the <strong>space bar</strong> to turn the wheel. Release to launch a spin.</p></div>`,
        post_trial_gap: 800,
        data: { phase: "spin_practice" },
    };

    const sliceCanvasHtml = (id, count) =>
        `<canvas id="${id}" class="train-slice" width="280" height="280" data-slice-count="${count}"></canvas>`;

    const paintSliceCanvases = (root = document) => {
        root.querySelectorAll("canvas[data-slice-count]").forEach((canvas) => {
            drawSlicePreview(canvas, Number(canvas.getAttribute("data-slice-count")));
        });
    };

    const makeTrainPage = (phase, html) => ({
        type: jsPsychHtmlButtonResponse,
        stimulus: `<div class="parent train-stage train-prompt">${html}</div>`,
        choices: ["Continue"],
        data: { phase },
        on_load: function() {
            paintSliceCanvases();
            const wheel = document.getElementById("train-wheel-preview");
            if (wheel) {
                drawWheelPreview(wheel, [
                    { value: 1, color: "#ffffff" },
                    { value: 2, color: "#ffffff" },
                    { value: 4, color: "#ffffff" },
                    { value: 5, color: "#ffffff" },
                ]);
            }
        },
        post_trial_gap: 400,
    });

    p.tankTraining = makeTrainPage(
        "tank_training",
        `<p><strong>Look! You have an empty tank, see?</strong></p>
         <p>You'll need some fish for your tank. The more fish, the better!</p>
         <img src="./img/empty tank.svg" alt="Empty fish tank" class="train-tank" />`
    );

    p.spinLearnIntro = makeTrainPage(
        "spin_learn_intro",
        `<p><strong>You can get fish by spinning wheels.</strong></p>
         <p>Let's learn how to spin a wheel!</p>
         <canvas id="train-wheel-preview" class="train-wheel" width="320" height="320"></canvas>`
    );

    p.sliceIntro = makeTrainPage(
        "slice_intro",
        `<p><strong>Each wheel you will spin has slices.</strong></p>
         <p>Each slice has a different number of fish.</p>
         <canvas id="train-wheel-preview" class="train-wheel" width="320" height="320"></canvas>`
    );

    p.sliceReveal = {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: `<div class="parent train-stage train-prompt">
                <p id="slice-reveal-text"><strong>Some slices have one fish.</strong></p>
            </div>
            <div id="slice-reveal-row" class="slice-teach-row"></div>
            <div class="scale-teach-next-wrap">
                <button type="button" id="slice-reveal-next" class="jspsych-btn thumbs-teach-next-btn">Next</button>
            </div>`,
        choices: "NO_KEYS",
        response_ends_trial: false,
        data: { phase: "slice_reveal" },
        on_load: function() {
            const labels = ["one fish", "two fish", "three fish", "four fish", "five fish"];
            let revealed = 1;
            const row = document.getElementById("slice-reveal-row");
            const text = document.getElementById("slice-reveal-text");
            const nextBtn = document.getElementById("slice-reveal-next");
            if (!row || !text || !nextBtn) return;

            const render = () => {
                row.innerHTML = "";
                for (let n = 1; n <= revealed; n++) {
                    const card = document.createElement("div");
                    card.className = "slice-card";
                    card.innerHTML = sliceCanvasHtml(`slice-reveal-${n}`, n) +
                        `<span class="slice-card-label">${n} fish</span>`;
                    row.appendChild(card);
                }
                paintSliceCanvases(row);
                if (revealed === 1) {
                    text.innerHTML = "<strong>Some slices have one fish.</strong>";
                } else if (revealed < 5) {
                    text.innerHTML = `<strong>Some have ${labels[revealed - 1]}.</strong>`;
                } else {
                    text.innerHTML = "<strong>Some have five fish.</strong>";
                }
                nextBtn.textContent = revealed >= 5 ? "Continue" : "Next";
            };

            render();
            nextBtn.addEventListener("click", () => {
                if (revealed >= 5) {
                    jsPsych.finishTrial({ phase: "slice_reveal" });
                    return;
                }
                revealed += 1;
                render();
            });
        },
        post_trial_gap: 400,
    };

    const sliceChoiceBtn = (count, canvasId) =>
        `<button class="jspsych-btn slice-choice-btn" type="button">` +
        sliceCanvasHtml(canvasId, count) +
        `</button>`;

    const sliceBetterItems = [
        { left: 2, right: 5, question: 1 },
        { left: 4, right: 1, question: 2 },
    ];

    p.sliceBetter = {
        timeline: sliceBetterItems.map((q) => makeCompareCheck({
            question: q.question,
            left: q.left,
            right: q.right,
            choices: [String(q.left), String(q.right)],
            buttonHtml: [
                sliceChoiceBtn(q.left, `slice-better-${q.question}-left`),
                sliceChoiceBtn(q.right, `slice-better-${q.question}-right`),
            ],
            dataExtra: { phase: "slice_better" },
            feedbackPhase: "slice_better_feedback",
            prompt: "Which slice is better?",
            showQuestionNumber: false,
            onLoad: function() {
                const group = document.getElementById("jspsych-html-button-response-btngroup");
                if (group) group.classList.add("slice-choice-row");
                paintSliceCanvases();
            },
            scoreChosen: (response) => {
                const chosen = [q.left, q.right][response];
                return {
                    chosen_face: chosen,
                    correct: chosen === Math.max(q.left, q.right),
                };
            },
        })),
    };

    const makeSameSliceCheck = ({ question, left, right, same }) => {
        let lastCorrect = false;
        let attempt = 0;
        const compare = {
            type: jsPsychHtmlButtonResponse,
            stimulus: `<div class="parent train-stage train-prompt face-compare">
                    <p><strong>Are these two slices the same?</strong></p>
                    <div class="slice-compare-row">
                        <div class="slice-card">${sliceCanvasHtml(`slice-same-${question}-left`, left)}</div>
                        <div class="slice-card">${sliceCanvasHtml(`slice-same-${question}-right`, right)}</div>
                    </div>
                </div>`,
            choices: ["Yes", "No"],
            button_html: [
                `<button class="jspsych-btn same-diff-btn" type="button">%choice%</button>`,
                `<button class="jspsych-btn same-diff-btn" type="button">%choice%</button>`,
            ],
            data: {
                phase: "slice_same",
                training_question: question,
                left_fish: left,
                right_fish: right,
            },
            on_load: function() {
                lastCorrect = false;
                const group = document.getElementById("jspsych-html-button-response-btngroup");
                if (group) group.classList.add("same-diff-row");
                paintSliceCanvases();
            },
            on_finish: function(data) {
                attempt += 1;
                const saidSame = data.response === 0;
                data.correct = saidSame === same;
                data.attempt = attempt;
                lastCorrect = data.correct;
            },
            post_trial_gap: 300,
        };
        const feedback = {
            type: jsPsychHtmlButtonResponse,
            stimulus: function() {
                const msg = lastCorrect ? "Correct!" : "That's not quite right. Try again!";
                return `<div class="parent face-compare"><p><strong>${msg}</strong></p></div>`;
            },
            choices: ["Continue"],
            data: { phase: "slice_same_feedback", training_question: question },
            on_finish: function(data) {
                data.correct = lastCorrect;
                data.attempt = attempt;
            },
            post_trial_gap: 300,
        };
        return {
            timeline: [compare, feedback],
            loop_function: function() {
                return !lastCorrect;
            },
        };
    };

    p.sliceSame = {
        timeline: [
            makeSameSliceCheck({ question: 1, left: 1, right: 1, same: true }),
            makeSameSliceCheck({ question: 2, left: 1, right: 4, same: false }),
        ],
    };

    p.questionsPracticeIntro = makeTrainPage(
        "questions_practice_intro",
        `<p><strong>Great! After each wheel you will answer some questions.</strong></p>
         <p>Let's practice answering some questions.</p>`
    );

    p.getFishTransition = makeTrainPage(
        "get_fish_transition",
        `<p><strong>Now it's time to get some fish!</strong></p>
         <img src="./img/empty tank.svg" alt="Empty fish tank" class="train-tank" />`
    );

   /*
    *
    *   TASK
    *
    */


    // fish wedges (value = fish count, 1–5)
    const wedges = {
        one:   { value: 1, color: "#ffffff" },
        two:   { value: 2, color: "#ffffff" },
        three: { value: 3, color: "#ffffff" },
        four:  { value: 4, color: "#ffffff" },
        five:  { value: 5, color: "#ffffff" },
    };

    const shuffleSeeded = (arr, seed) => {
        const a = arr.slice();
        let s = seed >>> 0;
        for (let i = a.length - 1; i > 0; i--) {
            s = (s * 1664525 + 1013904223) >>> 0;
            const j = s % (i + 1);
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };

    // fixed sequences shared by all participants: even overall, even first 4, shuffled rest
    const buildForcedOrder = (values, nSpins, seed) => {
        const perValue = nSpins / values.length;
        const firstBlockSize = 4;
        const firstPerValue = firstBlockSize / values.length;
        const first = [];
        const rest = [];
        for (const v of values) {
            for (let i = 0; i < firstPerValue; i++) first.push(v);
            for (let i = 0; i < perValue - firstPerValue; i++) rest.push(v);
        }
        return shuffleSeeded(first, seed).concat(shuffleSeeded(rest, seed + 1000));
    };

    const FORCE_SEED = 42;
    const highForced = buildForcedOrder([5, 4, 2, 1], 8, FORCE_SEED);
    const mediumForced = buildForcedOrder([4, 2], 8, FORCE_SEED + 1);
    const half51Forced = buildForcedOrder([5, 1], 8, FORCE_SEED + 2);
    jsPsych.data.addProperties({
        high_outcome_order: highForced.join("-"),
        medium_outcome_order: mediumForced.join("-"),
        half51_outcome_order: half51Forced.join("-"),
    });

    // six spinner types
    const wheelDefs = {
        high: {
            sectors: [ wedges.five, wedges.four, wedges.two, wedges.one ],
            spinner_type: "high",
            forced_outcomes: highForced,
        },
        medium: {
            sectors: [ wedges.four, wedges.two, wedges.four, wedges.two ],
            spinner_type: "medium",
            forced_outcomes: mediumForced,
        },
        low: {
            sectors: [ wedges.three, wedges.three, wedges.three, wedges.three ],
            spinner_type: "low",
        },
        all5: {
            sectors: [ wedges.five, wedges.five, wedges.five, wedges.five ],
            spinner_type: "all5",
        },
        all1: {
            sectors: [ wedges.one, wedges.one, wedges.one, wedges.one ],
            spinner_type: "all1",
        },
        half51: {
            sectors: [ wedges.five, wedges.one, wedges.five, wedges.one ],
            spinner_type: "half51",
            forced_outcomes: half51Forced,
        },
    };

    // six wheels; presentation order shuffled by jsPsych (randomize_order: true)
    const wheelKeys = ["high", "medium", "low", "all5", "all1", "half51"];
    const wheels = wheelKeys.map((key) => ({ ...wheelDefs[key] }));

    let scoreTracker = 0; // track current score
    let round = 1;  // track current round
    let presentedOrder = []; // actual spinner_type order as shown

    // trial: spinner
    const spin = {
        type: jsPsychCanvasButtonResponse,
        stimulus: function(c, spinnerData) {
            createSpinner(c, spinnerData, scoreTracker,
                jsPsych.timelineVariable('sectors'),
                jsPsych.timelineVariable('spinner_type'),
                jsPsych.timelineVariable('forced_outcomes'));
        },
        canvas_size: [500, 500],
        min_spins: 4,
        max_spins: 8,
        score: function() {
            return scoreTracker
        },
        post_trial_gap: 1000,
        data: {
            spinner_type: jsPsych.timelineVariable('spinner_type'),
            forced_outcomes: jsPsych.timelineVariable('forced_outcomes'),
        },
        on_load: function() {
            wheelsStarted = true;
            const zone = document.getElementById("hold-skip-zone");
            if (zone) zone.classList.add("is-inactive");
        },
        on_finish: function(data) {
            data.round = round;
            presentedOrder.push(data.spinner_type);
            data.order = presentedOrder.length - 1;
            data.order_perm = presentedOrder.join("-");
            jsPsych.data.addProperties({ order_perm: presentedOrder.join("-") });
            scoreTracker = data.score
        }
    };

    // trial: fun DV (thumbs scale)
    const funMeasure = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `<div class='parent liking-prompt'>
            <p><strong>How fun was that spinner?</strong></p>
        </div>`,
        choices: funLabels.slice(),
        button_html: funThumbButtons.slice(),
        margin_vertical: "8px",
        margin_horizontal: "10px",
        data: {
            spinner_type: jsPsych.timelineVariable('spinner_type'),
        },
        on_load: function() {
            const group = document.getElementById("jspsych-html-button-response-btngroup");
            if (group) group.classList.add("liking-thumb-row");
        },
        on_finish: function(data) {
            data.round = round;
            data.order = presentedOrder.length - 1;
            data.order_perm = presentedOrder.join("-");
            data.fun = data.response + 1; // 1 = Really Not Fun … 5 = Really Fun
            data.fun_label = funLabels[data.response];
        },
        post_trial_gap: 400,
    };

    // trial: flow DV
    const flowMeasure = {
        type: jsPsychSurveyLikert,
        questions: [
            {prompt: `During the last round of Spin the Wheel,<br>to what extent did you feel immersed and engaged in what you were doing?`,
            name: `flow`,
            labels: ['0<br>A little', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10<br>Extremely']},
        ],
        randomize_question_order: false,
        scale_width: 1100,
        data: {
            spinner_type: jsPsych.timelineVariable('spinner_type'),
        },
        on_finish: function(data) {
            data.round = round;
            data.order = presentedOrder.length - 1;
            data.order_perm = presentedOrder.join("-");
            let scoreArray = jsPsych.data.get().select('score').values;
            let outcomesArray = jsPsych.data.get().select('outcomes').values;
            data.score = scoreArray[scoreArray.length - 1];
            data.outcomes = outcomesArray[outcomesArray.length - 1];
            saveSurveyData(data);
        }
    };

    // trial: liking DV (clickable face scale)
    const likingMeasure = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `<div class='parent liking-prompt'>
            <p><strong>How much did you like that spinner?</strong></p>
        </div>`,
        choices: likingLabels.slice(),
        button_html: likingFaceButtons.slice(),
        margin_vertical: "8px",
        margin_horizontal: "10px",
        data: {
            spinner_type: jsPsych.timelineVariable('spinner_type'),
        },
        on_load: function() {
            const group = document.getElementById("jspsych-html-button-response-btngroup");
            if (group) group.classList.add("happiness-face-row");
        },
        on_finish: function(data) {
            data.round = round;
            data.order = presentedOrder.length - 1;
            data.order_perm = presentedOrder.join("-");
            data.liking = data.response + 1; // 1 = Really Don't Like … 5 = Really Like
            data.liking_label = likingLabels[data.response];
            let scoreArray = jsPsych.data.get().select('score').values;
            let outcomesArray = jsPsych.data.get().select('outcomes').values;
            data.score = scoreArray[scoreArray.length - 1];
            data.outcomes = outcomesArray[outcomesArray.length - 1];
        },
        post_trial_gap: 400,
    };

    // trial: focus DV (clickable brain scale)
    const focusMeasure = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `<div class='parent liking-prompt'>
            <p><strong>How focused were you during that spinner?</strong></p>
        </div>`,
        choices: focusLabels.slice(),
        button_html: focusBrainButtons.slice(),
        margin_vertical: "8px",
        margin_horizontal: "10px",
        data: {
            spinner_type: jsPsych.timelineVariable('spinner_type'),
        },
        on_load: function() {
            const group = document.getElementById("jspsych-html-button-response-btngroup");
            if (group) group.classList.add("focus-brain-row");
        },
        on_finish: function(data) {
            data.round = round;
            data.order = presentedOrder.length - 1;
            data.order_perm = presentedOrder.join("-");
            data.focus = data.response + 1; // 1 = Really Not Focused … 5 = Really Focused
            data.focus_label = focusLabels[data.response];
            let scoreArray = jsPsych.data.get().select('score').values;
            let outcomesArray = jsPsych.data.get().select('outcomes').values;
            data.score = scoreArray[scoreArray.length - 1];
            data.outcomes = outcomesArray[outcomesArray.length - 1];
            round++;
        },
        post_trial_gap: 400,
    };

    // timeline: main task
    p.task = {
        timeline: [
            spin,
            flowMeasure,
            funMeasure,
            likingMeasure,
            focusMeasure,
            {
                timeline: [p.wheelVideo],
                conditional_function: function() {
                    return presentedOrder.length < wheels.length;
                },
            },
        ],
        repetitions: 1,
        timeline_variables: wheels,
        randomize_order: true,
    };

    // bonus: choose one wheel, spin it 3 more times
    let chosenWheel = null;

    p.bonusChoice = {
        type: jsPsychHtmlButtonResponse,
        stimulus: `<div class='parent wheel-choice-prompt'>
            <p>Click the wheel you want.</p>
        </div>`,
        choices: function() {
            return presentedOrder.slice();
        },
        button_html: function() {
            return presentedOrder.map((key, i) =>
                `<button class="jspsych-btn wheel-choice-btn" type="button">` +
                `<canvas class="wheel-choice-canvas" data-wheel-idx="${i}" width="150" height="150"></canvas>` +
                `</button>`
            );
        },
        margin_vertical: "12px",
        margin_horizontal: "12px",
        data: { phase: "bonus_choice" },
        on_load: function() {
            presentedOrder.forEach((key, i) => {
                const canvas = document.querySelector(`canvas.wheel-choice-canvas[data-wheel-idx="${i}"]`);
                if (canvas) drawWheelPreview(canvas, wheelDefs[key].sectors);
            });
            const group = document.getElementById("jspsych-html-button-response-btngroup");
            if (group) group.classList.add("wheel-choice-grid");
        },
        on_finish: function(data) {
            const key = presentedOrder[data.response];
            chosenWheel = { ...wheelDefs[key] };
            data.chosen_spinner = key;
            data.order_perm = presentedOrder.join("-");
            jsPsych.data.addProperties({ chosen_spinner: key, order_perm: presentedOrder.join("-") });
        },
    };

    p.bonusSpin = {
        type: jsPsychCanvasButtonResponse,
        stimulus: function(c, spinnerData) {
            createSpinner(c, spinnerData, scoreTracker,
                chosenWheel.sectors,
                chosenWheel.spinner_type,
                chosenWheel.forced_outcomes);
        },
        canvas_size: [500, 500],
        min_spins: 3,
        max_spins: 3,
        score: function() {
            return scoreTracker;
        },
        post_trial_gap: 1000,
        data: {
            phase: "bonus",
            bonus_round: 1,
        },
        on_finish: function(data) {
            data.spinner_type = chosenWheel ? chosenWheel.spinner_type : null;
            data.chosen_spinner = chosenWheel ? chosenWheel.spinner_type : null;
            scoreTracker = data.score;
        },
    };

   /*
    *
    *   SAVE DATA
    *
    */

    // CSV is uploaded once in jsPsych on_finish (see utils.js) to Zenodo via DataPipe;
    // nothing is saved on the participant's computer

    return p;

}());

const SKIP_CONSENT = false;
let skipEyeTracking = false;
let skipToFirstWheel = false;
let wheelsStarted = false;

const enterStudyFullscreen = () => {
    const root = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return;
    try {
        const result = req.call(root);
        if (result && typeof result.catch === "function") result.catch(() => {});
    } catch (_) {}
};

const keepStudyFullscreen = () => {
    enterStudyFullscreen();
    if (window.__studyFullscreenKeep) return;
    window.__studyFullscreenKeep = true;
    document.addEventListener("pointerdown", () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            enterStudyFullscreen();
        }
    }, true);
};

const markSkippable = (node) => {
    if (Array.isArray(node)) return node.map(markSkippable);
    if (!node || typeof node !== "object") return node;
    // jsPsych only honors conditional_function on timeline nodes, so wrap leaf trials.
    if (!node.timeline) {
        return {
            timeline: [node],
            conditional_function: () => !skipToFirstWheel,
        };
    }
    const next = Object.assign({}, node);
    next.timeline = markSkippable(next.timeline);
    const prevCond = next.conditional_function;
    next.conditional_function = function() {
        if (skipToFirstWheel) return false;
        return typeof prevCond === "function" ? prevCond.call(this) : true;
    };
    if (typeof next.loop_function === "function") {
        const prevLoop = next.loop_function;
        next.loop_function = function(data) {
            if (skipToFirstWheel) return false;
            return prevLoop.call(this, data);
        };
    }
    return next;
};

const jumpToFirstWheel = () => {
    if (wheelsStarted || skipToFirstWheel) return;
    keepStudyFullscreen();
    skipToFirstWheel = true;
    skipEyeTracking = true;
    const zone = document.getElementById("hold-skip-zone");
    if (zone) zone.classList.add("is-inactive");
    document.querySelectorAll("video").forEach((video) => {
        try { video.pause(); } catch (_) {}
    });

    if (runMode == null) {
        const input = document.getElementById("home-participant-id");
        const chosen = document.querySelector('input[name="home-age-group"]:checked');
        const id = ((input && input.value) || "").trim() || "test";
        runMode = "full";
        ageGroup = chosen ? chosen.value : "adult";
        setSubject(id);
        installStudyFocusGuard();
    }

    try {
        jsPsych.finishTrial({ skipped_to_wheels: true });
    } catch (_) {}
};

const installHoldSkipToWheels = () => {
    if (document.getElementById("hold-skip-zone")) return;
    const zone = document.createElement("div");
    zone.id = "hold-skip-zone";
    zone.setAttribute("aria-hidden", "true");
    document.documentElement.appendChild(zone);

    let holdTimer = null;
    const clearHold = () => {
        if (holdTimer != null) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
    };
    const startHold = (e) => {
        if (wheelsStarted) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        keepStudyFullscreen();
        clearHold();
        holdTimer = setTimeout(() => {
            holdTimer = null;
            jumpToFirstWheel();
        }, 2000);
    };

    zone.addEventListener("pointerdown", startHold);
    zone.addEventListener("pointerup", clearHold);
    zone.addEventListener("pointerleave", clearHold);
    zone.addEventListener("pointercancel", clearHold);
};

const gazeTargetsFor = (trial) => {
    if (trial.type === jsPsychCanvasButtonResponse) {
        return ["#jspsych-canvas-stimulus"];
    }
    if (trial.type === jsPsychHtmlButtonResponse) {
        return ["#jspsych-html-button-response-btngroup"];
    }
    const stim = typeof trial.stimulus === "string" ? trial.stimulus : "";
    const targets = [];
    if (stim.indexOf('id="intro-video"') !== -1) targets.push("#intro-video");
    if (stim.indexOf('id="outro-video"') !== -1) targets.push("#outro-video");
    return targets;
};

const attachGaze = (node) => {
    if (Array.isArray(node)) return node.map(attachGaze);
    if (!node || typeof node !== "object") return node;
    const next = Object.assign({}, node);
    if (next.timeline) next.timeline = attachGaze(next.timeline);
    if (next.type) {
        const targets = gazeTargetsFor(next);
        const userOnStart = next.on_start;
        const userOnLoad = next.on_load;
        const userOnFinish = next.on_finish;
        next.on_start = function(trial) {
            if (!skipEyeTracking) {
                const existing = trial.extensions || [];
                trial.extensions = existing.concat([{
                    type: jsPsychExtensionWebgazer,
                    params: { targets },
                }]);
            }
            if (typeof userOnStart === "function") userOnStart(trial);
        };
        next.on_load = function() {
            if (!skipEyeTracking) {
                TrialTiming.begin();
                if (window.SpinnerIris) window.SpinnerIris.beginTrial();
            }
            if (typeof userOnLoad === "function") userOnLoad.apply(this, arguments);
        };
        next.on_finish = function(data) {
            if (!skipEyeTracking) {
                if (window.SpinnerIris) data.iris_data = window.SpinnerIris.endTrial();
                Object.assign(data, TrialTiming.end(data));
            }
            if (typeof userOnFinish === "function") return userOnFinish.apply(this, arguments);
        };
    }
    return next;
};

const preTaskPath = [exp.soundCheck];
if (!SKIP_CONSENT) preTaskPath.push(exp.consent);
preTaskPath.push(
    exp.cameraInstructions,
    {
        timeline: [
            exp.initCamera,
            exp.calibrationInstructions,
            exp.calibration,
            exp.validationPreInstructions,
            exp.validationPre,
            exp.calibrationDone,
        ],
        conditional_function: () => !skipEyeTracking,
    },
    ...attachGaze([
        exp.sessionCode,
        exp.introVideo,
        exp.tankTraining,
        exp.spinLearnIntro,
        exp.spinPractice,
        exp.sliceIntro,
        exp.sliceReveal,
        exp.sliceBetter,
        exp.sliceSame,
        exp.questionsPracticeIntro,
        exp.likingTraining,
        exp.thumbsTraining,
        exp.focusTraining,
        exp.getFishTransition,
        exp.introVideo,
    ])
);

const fullPath = [
    ...markSkippable(preTaskPath),
    ...attachGaze([
        exp.task,
        exp.chooseTransition,
        exp.bonusChoice,
        exp.bonusSpin,
    ]),
    ...attachGaze([exp.outroVideo]),
];

const timeline = [
    exp.home,
    {
        timeline: fullPath,
        conditional_function: () => runMode === "full",
    },
    {
        timeline: [exp.task],
        conditional_function: () => runMode === "test",
    },
];

jsPsych.run(timeline);
installHoldSkipToWheels();
