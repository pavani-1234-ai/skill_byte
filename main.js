document.addEventListener('DOMContentLoaded', () => {
    // Theme Toggle Logic
    const themeToggle = document.getElementById('theme-toggle');
    const htmlElement = document.documentElement;
    
    // Check for saved theme preference or use system preference
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    
    if (savedTheme) {
        htmlElement.setAttribute('data-theme', savedTheme);
    } else if (systemPrefersLight) {
        htmlElement.setAttribute('data-theme', 'light');
    }

    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    // Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Scroll Reveal Animations
    const revealElements = document.querySelectorAll('.scroll-reveal');
    
    const revealOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };
    
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
                
                // Trigger counter animation if inside the reveal element
                const counters = entry.target.querySelectorAll('.counter');
                counters.forEach(counter => animateCounter(counter));
            }
        });
    }, revealOptions);

    revealElements.forEach(el => revealObserver.observe(el));

    // Animated Counters (for Hero section stats)
    // The hero section is visible immediately, so we just run it after a short delay
    setTimeout(() => {
        const heroCounters = document.querySelectorAll('.hero-stats .counter');
        heroCounters.forEach(counter => animateCounter(counter));
    }, 500);

    function animateCounter(counter) {
        const target = counter.getAttribute('data-target');
        const isStringTarget = target.includes('M'); // E.g., 2M
        const targetValue = parseFloat(target.replace(/[^0-9.]/g, ''));
        
        let startTime = null;
        const duration = 2000; // 2 seconds

        function updateCounter(currentTime) {
            if (!startTime) startTime = currentTime;
            const progress = Math.min((currentTime - startTime) / duration, 1);
            
            // Ease out quad
            const easeProgress = progress * (2 - progress);
            
            let currentValue = (easeProgress * targetValue).toFixed(0);
            
            if (isStringTarget) {
                counter.innerText = currentValue + 'M';
            } else {
                counter.innerText = currentValue;
            }

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                counter.innerText = target;
            }
        }
        
        requestAnimationFrame(updateCounter);
    }

    // AI Interactive Demo Logic
    const generateBtn = document.getElementById('generate-ai-path');
    const aiResult = document.getElementById('ai-result');
    const curriculumList = document.querySelector('.curriculum-list');
    const btnText = generateBtn.querySelector('.btn-text');
    const loader = generateBtn.querySelector('.loader');

    generateBtn.addEventListener('click', () => {
        const role = document.getElementById('user-role').value || 'Professional';
        const goal = document.getElementById('user-goal').value || 'General Skills';

        // UI Loading State
        btnText.style.display = 'none';
        loader.style.display = 'inline-block';
        aiResult.classList.add('hidden');
        curriculumList.innerHTML = '';

        // Call Python Backend API
        fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ role, goal })
        })
        .then(response => response.json())
        .then(data => {
            // Restore Button UI
            btnText.style.display = 'inline';
            loader.style.display = 'none';
            
            // Generate Curriculum from backend response
            const courses = data.curriculum;

            courses.forEach((course, index) => {
                const li = document.createElement('li');
                li.style.animationDelay = `${index * 0.2}s`;
                li.classList.add('curriculum-item');
                
                const header = document.createElement('div');
                header.classList.add('curriculum-item-header');
                header.innerHTML = `
                    <span class="curriculum-item-title">${course}</span>
                    <svg class="curriculum-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                `;
                li.appendChild(header);

                // Generate lesson details for this course
                const details = generateLessonDetails(course, index);
                const detailsDiv = document.createElement('div');
                detailsDiv.classList.add('curriculum-item-details');
                detailsDiv.innerHTML = `
                    <p class="lesson-desc">${details.description}</p>
                    <div class="lesson-meta-row">
                        <span class="lesson-tag"><span class="tag-icon">🕒</span> ${details.duration} min</span>
                        <span class="lesson-tag"><span class="tag-icon">📊</span> ${details.difficulty}</span>
                        <span class="lesson-tag"><span class="tag-icon">⚡</span> +${details.xp} XP</span>
                    </div>
                    <div class="lesson-topics">
                        <strong>You'll learn:</strong>
                        <ul>${details.topics.map(t => `<li>${t}</li>`).join('')}</ul>
                    </div>
                    <button class="btn btn-primary btn-start-lesson" data-course="${course}" data-index="${index}">
                        ▶ Start Lesson
                    </button>
                `;
                li.appendChild(detailsDiv);

                // Toggle expand/collapse on click
                header.addEventListener('click', () => {
                    const isOpen = li.classList.contains('expanded');
                    // Close all others
                    document.querySelectorAll('.curriculum-item.expanded').forEach(item => {
                        if (item !== li) item.classList.remove('expanded');
                    });
                    li.classList.toggle('expanded', !isOpen);
                });

                curriculumList.appendChild(li);
            });

            // Add "Start Lesson" button event listeners
            document.querySelectorAll('.btn-start-lesson').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const courseName = btn.getAttribute('data-course');
                    const courseIndex = parseInt(btn.getAttribute('data-index'));
                    openCourseModal(courseName, courseIndex);
                });
            });

            aiResult.classList.remove('hidden');
        })
        .catch(error => {
            console.error('Error fetching curriculum:', error);
            btnText.style.display = 'inline';
            loader.style.display = 'none';
            alert("Error connecting to backend server.");
        });
    });

    // Generate contextual lesson details based on course name
    function generateLessonDetails(course, index) {
        const difficulties = ['Beginner', 'Intermediate', 'Intermediate', 'Advanced'];
        const durations = [4, 5, 5, 6];
        const xps = [30, 50, 50, 75];

        const topicSets = [
            ['Core principles & frameworks', 'Real-world case studies', 'Actionable takeaways'],
            ['Proven strategies & techniques', 'Tool recommendations', 'Quick-win exercises'],
            ['AI-powered workflows', 'Automation shortcuts', 'Hands-on practice prompts'],
            ['Leadership mindset shifts', 'Decision-making frameworks', 'Strategic planning templates']
        ];

        const descriptions = [
            `Master the fundamentals of ${course.toLowerCase()} with bite-sized, actionable lessons designed for busy professionals.`,
            `Discover proven techniques to boost your skills in ${course.toLowerCase()} and apply them immediately.`,
            `Learn how AI can supercharge your workflow with practical, hands-on exercises you can complete in minutes.`,
            `Develop the strategic mindset needed for ${course.toLowerCase()} with real-world frameworks and templates.`
        ];

        return {
            description: descriptions[index % descriptions.length],
            duration: durations[index % durations.length],
            difficulty: difficulties[index % difficulties.length],
            xp: xps[index % xps.length],
            topics: topicSets[index % topicSets.length]
        };
    }

    // Lesson Modal
    function openLessonModal(courseName, courseIndex) {
        // Remove any existing modal
        const existing = document.getElementById('lesson-modal');
        if (existing) existing.remove();

        const details = generateLessonDetails(courseName, courseIndex);
        const lessonSections = generateLessonContent(courseName, courseIndex);

        const modal = document.createElement('div');
        modal.id = 'lesson-modal';
        modal.classList.add('lesson-modal-overlay');
        modal.innerHTML = `
            <div class="lesson-modal">
                <div class="lesson-modal-header">
                    <div>
                        <span class="lesson-modal-badge">${details.difficulty} · ${details.duration} min · +${details.xp} XP</span>
                        <h2>${courseName}</h2>
                    </div>
                    <button class="lesson-modal-close" id="close-lesson-modal">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div class="lesson-modal-progress">
                    <div class="lesson-progress-bar">
                        <div class="lesson-progress-fill" id="lesson-progress-fill" style="width: 0%"></div>
                    </div>
                    <span class="lesson-progress-text" id="lesson-progress-text">0 / ${lessonSections.length} sections</span>
                </div>
                <div class="lesson-modal-body" id="lesson-modal-body">
                    ${lessonSections.map((section, i) => `
                        <div class="lesson-section ${i === 0 ? 'active' : ''}" data-section="${i}">
                            <div class="lesson-section-header">
                                <span class="section-number">${i + 1}</span>
                                <h3>${section.title}</h3>
                                <span class="section-check" id="check-${i}">○</span>
                            </div>
                            <div class="lesson-section-content">
                                <p>${section.content}</p>
                                ${section.tip ? `<div class="lesson-tip">💡 <strong>Pro Tip:</strong> ${section.tip}</div>` : ''}
                                <button class="btn btn-primary btn-complete-section" data-section="${i}">Mark Complete ✓</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="lesson-modal-footer" id="lesson-modal-footer" style="display:none;">
                    <div class="lesson-complete-msg">
                        <span class="complete-icon">🎉</span>
                        <h3>Lesson Complete!</h3>
                        <p>Now test your knowledge with a quick quiz!</p>
                        <button class="btn btn-primary btn-large" id="btn-take-quiz">📝 Take Quiz</button>
                        <button class="btn btn-secondary" id="close-lesson-done" style="margin-top:0.75rem;">Skip & Continue</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Animate in
        requestAnimationFrame(() => modal.classList.add('visible'));

        // Close button
        document.getElementById('close-lesson-modal').addEventListener('click', () => closeLessonModal(modal));

        // Take Quiz button
        document.getElementById('btn-take-quiz')?.addEventListener('click', () => {
            closeLessonModal(modal);
            setTimeout(() => openQuizModal(courseName, courseIndex, details.xp), 350);
        });
        document.getElementById('close-lesson-done')?.addEventListener('click', () => closeLessonModal(modal));

        // Close on overlay click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeLessonModal(modal);
        });

        // Section expand/collapse
        modal.querySelectorAll('.lesson-section-header').forEach(header => {
            header.addEventListener('click', () => {
                const section = header.parentElement;
                const isActive = section.classList.contains('active');
                // Close all sections
                modal.querySelectorAll('.lesson-section').forEach(s => s.classList.remove('active'));
                if (!isActive) section.classList.add('active');
            });
        });

        // Complete section buttons
        let completedSections = new Set();
        modal.querySelectorAll('.btn-complete-section').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sectionIdx = parseInt(btn.getAttribute('data-section'));
                completedSections.add(sectionIdx);

                // Update check icon
                const check = document.getElementById(`check-${sectionIdx}`);
                if (check) { check.textContent = '✅'; check.classList.add('completed'); }

                // Update button
                btn.textContent = 'Completed ✓';
                btn.disabled = true;
                btn.classList.add('btn-completed');

                // Update progress bar
                const progress = (completedSections.size / lessonSections.length) * 100;
                document.getElementById('lesson-progress-fill').style.width = `${progress}%`;
                document.getElementById('lesson-progress-text').textContent = `${completedSections.size} / ${lessonSections.length} sections`;

                // Auto-open next section
                const nextSection = modal.querySelector(`.lesson-section[data-section="${sectionIdx + 1}"]`);
                if (nextSection) {
                    modal.querySelectorAll('.lesson-section').forEach(s => s.classList.remove('active'));
                    nextSection.classList.add('active');
                    nextSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }

                // All done?
                if (completedSections.size === lessonSections.length) {
                    setTimeout(() => {
                        document.getElementById('lesson-modal-footer').style.display = 'flex';
                        document.getElementById('lesson-modal-footer').scrollIntoView({ behavior: 'smooth' });
                    }, 500);
                }
            });
        });
    }

    function closeLessonModal(modal) {
        modal.classList.remove('visible');
        setTimeout(() => modal.remove(), 300);
    }

    // Generate lesson content sections for a course
    function generateLessonContent(courseName, courseIndex) {
        const allLessons = [
            // Course 0: Communication-type
            [
                { title: 'Why This Skill Matters', content: `In today's fast-paced professional world, ${courseName.toLowerCase()} is a critical differentiator. Studies show that professionals who invest in this area see a 40% increase in career advancement opportunities.`, tip: 'Set a micro-goal: practice one technique from this lesson today in a real conversation or meeting.' },
                { title: 'The Core Framework', content: 'Every effective communicator follows a simple 3-step framework: <strong>Context → Message → Action</strong>. Start by establishing shared context, deliver your message with clarity, and always end with a clear call to action.', tip: null },
                { title: 'Practice Exercise', content: 'Think of your last important email or message. Rewrite it using the Context → Message → Action framework. Notice how it becomes shorter, clearer, and more actionable.', tip: 'Time yourself — you should be able to apply this framework in under 2 minutes.' }
            ],
            // Course 1: Productivity-type
            [
                { title: 'The Productivity Paradox', content: `Most people confuse being busy with being productive. This lesson on ${courseName.toLowerCase()} will help you focus on high-impact activities that create real results, not just check boxes.`, tip: 'Track your time for one day — you\'ll be surprised where the hours actually go.' },
                { title: 'The 2-Minute Rule', content: 'If a task takes less than 2 minutes, do it immediately. This simple rule eliminates the mental overhead of tracking small tasks and keeps your focus on bigger goals.', tip: null },
                { title: 'Build Your System', content: 'Create a "Top 3" list every morning — the three most important outcomes you want by end of day. Everything else is secondary. This alone can double your effective output.', tip: 'Use the last 5 minutes of your workday to prepare tomorrow\'s Top 3.' }
            ],
            // Course 2: AI Workflows
            [
                { title: 'AI as Your Co-Pilot', content: `${courseName} isn't about replacing your skills — it's about amplifying them. Learn to use AI tools as intelligent assistants that handle repetitive tasks while you focus on creative and strategic work.`, tip: 'Start with one repetitive task you do daily. Try automating it with AI this week.' },
                { title: 'The Prompt Engineering Basics', content: 'Great AI output starts with great input. Use the <strong>Role + Task + Format</strong> pattern: tell the AI who it should act as, what you need done, and how you want the output formatted.', tip: null },
                { title: 'Hands-On Challenge', content: 'Take a document you recently wrote (email, report, proposal). Ask an AI to improve it using the Role + Task + Format pattern. Compare the results and iterate on your prompt.', tip: 'Save your best prompts in a personal "prompt library" for reuse.' }
            ],
            // Course 3: Leadership/Strategy
            [
                { title: 'The Strategic Mindset', content: `${courseName} requires thinking beyond day-to-day tasks. Strategic leaders ask "Why?" before "How?" — ensuring every action aligns with larger goals and creates compounding value over time.`, tip: 'Before your next meeting, write down the one strategic outcome you want from it.' },
                { title: 'Decision-Making Frameworks', content: 'Use the <strong>ICE Framework</strong> to prioritize decisions: <strong>Impact</strong> (how big?), <strong>Confidence</strong> (how sure?), <strong>Ease</strong> (how quick?). Score each 1-10 and multiply. The highest score wins.', tip: null },
                { title: 'Your Action Plan', content: 'Identify one decision you\'ve been postponing. Apply the ICE Framework right now. Score your options, pick the winner, and commit to acting on it within 24 hours.', tip: 'Share your decision with a colleague — accountability dramatically increases follow-through.' }
            ]
        ];

        return allLessons[courseIndex % allLessons.length];
    }

    // ===== QUIZ SYSTEM =====

    function generateQuizQuestions(courseName, courseIndex) {
        const allQuizzes = [
            // Course 0: Communication
            [
                {
                    question: 'What is the 3-step communication framework taught in this lesson?',
                    options: ['Plan → Execute → Review', 'Context → Message → Action', 'Listen → Think → Respond', 'Research → Draft → Send'],
                    correct: 1
                },
                {
                    question: 'By what percentage can investing in communication skills increase career advancement?',
                    options: ['10%', '25%', '40%', '60%'],
                    correct: 2
                },
                {
                    question: 'What should every effective message end with?',
                    options: ['A question', 'A clear call to action', 'A summary of key points', 'A polite greeting'],
                    correct: 1
                },
                {
                    question: 'Which best describes the purpose of the "Context" step in the framework?',
                    options: ['To show your expertise', 'To establish shared understanding', 'To set a deadline', 'To introduce yourself'],
                    correct: 1
                },
                {
                    question: 'In the practice exercise, what were you asked to rewrite?',
                    options: ['A resume', 'A social media post', 'An important email or message', 'A project proposal'],
                    correct: 2
                }
            ],
            // Course 1: Productivity
            [
                {
                    question: 'What is the "2-Minute Rule"?',
                    options: ['Spend 2 minutes planning each day', 'If a task takes less than 2 minutes, do it now', 'Take a 2-minute break every hour', 'Limit meetings to 2 minutes'],
                    correct: 1
                },
                {
                    question: 'What is the "Top 3" productivity system?',
                    options: ['Complete 3 tasks per hour', 'List the 3 most important outcomes each morning', 'Work in 3-hour blocks', 'Have 3 team meetings daily'],
                    correct: 1
                },
                {
                    question: 'What is the main difference between being busy and being productive?',
                    options: ['Busy people work longer hours', 'Productive people focus on high-impact activities', 'There is no difference', 'Busy people earn more money'],
                    correct: 1
                },
                {
                    question: 'When should you prepare tomorrow\'s Top 3 list?',
                    options: ['First thing in the morning', 'During lunch break', 'Last 5 minutes of the workday', 'On the weekend'],
                    correct: 2
                },
                {
                    question: 'What does the 2-Minute Rule help eliminate?',
                    options: ['Long meetings', 'Mental overhead of tracking small tasks', 'Email clutter', 'Social media distractions'],
                    correct: 1
                }
            ],
            // Course 2: AI Workflows
            [
                {
                    question: 'What is the recommended prompt pattern for AI tools?',
                    options: ['Question → Answer → Follow-up', 'Role + Task + Format', 'Input → Process → Output', 'Who → What → When'],
                    correct: 1
                },
                {
                    question: 'What is the best way to think of AI in your workflow?',
                    options: ['A replacement for your skills', 'An intelligent co-pilot that amplifies your skills', 'A tool only for developers', 'A temporary trend'],
                    correct: 1
                },
                {
                    question: 'What was recommended to save for reuse?',
                    options: ['AI-generated images', 'Your best prompts in a prompt library', 'Chat conversation logs', 'API keys'],
                    correct: 1
                },
                {
                    question: 'What should you start automating with AI first?',
                    options: ['Strategic decisions', 'Creative writing', 'One repetitive daily task', 'All your work at once'],
                    correct: 2
                },
                {
                    question: 'In the "Role" part of the prompt pattern, what do you tell the AI?',
                    options: ['Your name', 'Who it should act as', 'How long to take', 'What tools to use'],
                    correct: 1
                }
            ],
            // Course 3: Leadership/Strategy
            [
                {
                    question: 'What does the ICE Framework stand for?',
                    options: ['Innovation, Creativity, Execution', 'Impact, Confidence, Ease', 'Insight, Clarity, Efficiency', 'Ideation, Commitment, Evaluation'],
                    correct: 1
                },
                {
                    question: 'How do you score options using the ICE Framework?',
                    options: ['Add the three scores together', 'Score each 1-10 and multiply', 'Rank them in order', 'Use a weighted average'],
                    correct: 1
                },
                {
                    question: 'What question should strategic leaders ask first?',
                    options: ['How?', 'When?', 'Why?', 'Who?'],
                    correct: 2
                },
                {
                    question: 'What dramatically increases follow-through on decisions?',
                    options: ['Writing it in a journal', 'Setting a phone reminder', 'Sharing your decision with a colleague', 'Sleeping on it'],
                    correct: 2
                },
                {
                    question: 'What is the key mindset shift for strategic thinking?',
                    options: ['Work faster on daily tasks', 'Think beyond day-to-day tasks for compounding value', 'Delegate everything', 'Focus only on short-term wins'],
                    correct: 1
                }
            ]
        ];

        return allQuizzes[courseIndex % allQuizzes.length];
    }

    function openQuizModal(courseName, courseIndex, xpReward) {
        const existing = document.getElementById('quiz-modal');
        if (existing) existing.remove();

        const questions = generateQuizQuestions(courseName, courseIndex);
        let currentQuestion = 0;
        let answers = new Array(questions.length).fill(-1);
        let answered = new Array(questions.length).fill(false);

        const modal = document.createElement('div');
        modal.id = 'quiz-modal';
        modal.classList.add('lesson-modal-overlay');

        function renderQuestion() {
            const q = questions[currentQuestion];
            const isLast = currentQuestion === questions.length - 1;
            const userAnswer = answers[currentQuestion];
            const isAnswered = answered[currentQuestion];

            modal.innerHTML = `
                <div class="lesson-modal quiz-modal-card">
                    <div class="lesson-modal-header">
                        <div>
                            <span class="lesson-modal-badge">Quiz · ${courseName}</span>
                            <h2>Question ${currentQuestion + 1} of ${questions.length}</h2>
                        </div>
                        <button class="lesson-modal-close" id="close-quiz-modal">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>
                    <div class="lesson-modal-progress">
                        <div class="lesson-progress-bar">
                            <div class="lesson-progress-fill" style="width: ${((currentQuestion + (isAnswered ? 1 : 0)) / questions.length) * 100}%"></div>
                        </div>
                        <span class="lesson-progress-text">${currentQuestion + (isAnswered ? 1 : 0)} / ${questions.length}</span>
                    </div>
                    <div class="quiz-body">
                        <p class="quiz-question-text">${q.question}</p>
                        <div class="quiz-options-grid">
                            ${q.options.map((opt, i) => {
                                let cls = 'quiz-option';
                                if (isAnswered) {
                                    if (i === q.correct) cls += ' quiz-correct';
                                    else if (i === userAnswer && i !== q.correct) cls += ' quiz-wrong';
                                    else cls += ' quiz-disabled';
                                } else if (userAnswer === i) {
                                    cls += ' quiz-selected';
                                }
                                return `<button class="${cls}" data-opt="${i}" ${isAnswered ? 'disabled' : ''}>
                                    <span class="quiz-opt-letter">${String.fromCharCode(65 + i)}</span>
                                    <span class="quiz-opt-text">${opt}</span>
                                    ${isAnswered && i === q.correct ? '<span class="quiz-opt-icon">✅</span>' : ''}
                                    ${isAnswered && i === userAnswer && i !== q.correct ? '<span class="quiz-opt-icon">❌</span>' : ''}
                                </button>`;
                            }).join('')}
                        </div>
                        ${isAnswered ? `
                            <div class="quiz-feedback ${userAnswer === q.correct ? 'quiz-feedback-correct' : 'quiz-feedback-wrong'}">
                                ${userAnswer === q.correct 
                                    ? '🎯 <strong>Correct!</strong> Great job!' 
                                    : `❌ <strong>Incorrect.</strong> The correct answer is: <strong>${q.options[q.correct]}</strong>`}
                            </div>
                        ` : ''}
                    </div>
                    <div class="quiz-nav">
                        <button class="btn btn-secondary" id="quiz-prev" ${currentQuestion === 0 ? 'disabled' : ''}>← Previous</button>
                        ${isAnswered 
                            ? (isLast 
                                ? '<button class="btn btn-primary" id="quiz-finish">View Results 🏆</button>'
                                : '<button class="btn btn-primary" id="quiz-next">Next Question →</button>')
                            : '<button class="btn btn-primary" id="quiz-submit" disabled>Confirm Answer</button>'
                        }
                    </div>
                </div>
            `;

            // Close button
            document.getElementById('close-quiz-modal').addEventListener('click', () => {
                modal.classList.remove('visible');
                setTimeout(() => modal.remove(), 300);
            });

            // Option selection
            if (!isAnswered) {
                modal.querySelectorAll('.quiz-option').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const optIdx = parseInt(btn.getAttribute('data-opt'));
                        answers[currentQuestion] = optIdx;
                        // Update selection visuals
                        modal.querySelectorAll('.quiz-option').forEach(b => b.classList.remove('quiz-selected'));
                        btn.classList.add('quiz-selected');
                        // Enable submit button
                        document.getElementById('quiz-submit').disabled = false;
                    });
                });

                // Submit answer
                document.getElementById('quiz-submit')?.addEventListener('click', () => {
                    if (answers[currentQuestion] === -1) return;
                    answered[currentQuestion] = true;
                    renderQuestion(); // Re-render to show feedback
                });
            }

            // Navigation
            document.getElementById('quiz-prev')?.addEventListener('click', () => {
                if (currentQuestion > 0) {
                    currentQuestion--;
                    renderQuestion();
                }
            });

            document.getElementById('quiz-next')?.addEventListener('click', () => {
                if (currentQuestion < questions.length - 1) {
                    currentQuestion++;
                    renderQuestion();
                }
            });

            // Finish quiz
            document.getElementById('quiz-finish')?.addEventListener('click', () => {
                showQuizResults(modal, questions, answers, courseName, xpReward);
            });
        }

        document.body.appendChild(modal);
        requestAnimationFrame(() => modal.classList.add('visible'));
        renderQuestion();
    }

    function showQuizResults(modal, questions, answers, courseName, baseXp) {
        let correctCount = 0;
        questions.forEach((q, i) => {
            if (answers[i] === q.correct) correctCount++;
        });

        const percentage = Math.round((correctCount / questions.length) * 100);
        const passed = percentage >= 60;
        const bonusXp = passed ? Math.round(baseXp * (percentage / 100)) : 0;
        const totalXp = baseXp + bonusXp;

        let grade, gradeColor, gradeEmoji;
        if (percentage >= 90) { grade = 'A+'; gradeColor = '#00E676'; gradeEmoji = '🏆'; }
        else if (percentage >= 80) { grade = 'A'; gradeColor = '#00C853'; gradeEmoji = '🌟'; }
        else if (percentage >= 70) { grade = 'B'; gradeColor = '#00C6FF'; gradeEmoji = '👏'; }
        else if (percentage >= 60) { grade = 'C'; gradeColor = '#FFC107'; gradeEmoji = '👍'; }
        else if (percentage >= 50) { grade = 'D'; gradeColor = '#FF9800'; gradeEmoji = '📚'; }
        else { grade = 'F'; gradeColor = '#FF5252'; gradeEmoji = '💪'; }

        modal.innerHTML = `
            <div class="lesson-modal quiz-modal-card quiz-results-card">
                <div class="lesson-modal-header">
                    <div>
                        <span class="lesson-modal-badge">Quiz Results · ${courseName}</span>
                        <h2>Quiz Complete!</h2>
                    </div>
                    <button class="lesson-modal-close" id="close-results-modal">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div class="quiz-results-body">
                    <div class="quiz-score-hero">
                        <div class="quiz-score-circle" style="--score-color: ${gradeColor}">
                            <span class="quiz-score-percent">${percentage}%</span>
                            <span class="quiz-score-grade">${grade}</span>
                        </div>
                        <div class="quiz-score-emoji">${gradeEmoji}</div>
                        <h3 class="quiz-score-title">${passed ? 'Congratulations!' : 'Keep Learning!'}</h3>
                        <p class="quiz-score-subtitle">${passed 
                            ? `You scored ${correctCount}/${questions.length} — Well done!` 
                            : `You scored ${correctCount}/${questions.length} — Review the lesson and try again!`}</p>
                    </div>

                    <div class="quiz-stats-row">
                        <div class="quiz-stat-card">
                            <span class="quiz-stat-value" style="color: #00E676;">✅ ${correctCount}</span>
                            <span class="quiz-stat-label">Correct</span>
                        </div>
                        <div class="quiz-stat-card">
                            <span class="quiz-stat-value" style="color: #FF5252;">❌ ${questions.length - correctCount}</span>
                            <span class="quiz-stat-label">Wrong</span>
                        </div>
                        <div class="quiz-stat-card">
                            <span class="quiz-stat-value" style="color: var(--accent-blue);">⚡ +${totalXp}</span>
                            <span class="quiz-stat-label">XP Earned</span>
                        </div>
                    </div>

                    ${bonusXp > 0 ? `
                        <div class="quiz-xp-bonus">
                            🎁 <strong>Quiz Bonus:</strong> +${bonusXp} XP for scoring ${percentage}%!
                        </div>
                    ` : ''}

                    <div class="quiz-breakdown">
                        <h4>Question Breakdown</h4>
                        ${questions.map((q, i) => {
                            const isCorrect = answers[i] === q.correct;
                            return `
                                <div class="quiz-breakdown-item ${isCorrect ? 'breakdown-correct' : 'breakdown-wrong'}">
                                    <div class="breakdown-header">
                                        <span class="breakdown-icon">${isCorrect ? '✅' : '❌'}</span>
                                        <span class="breakdown-q">Q${i + 1}: ${q.question}</span>
                                    </div>
                                    <div class="breakdown-answers">
                                        <div class="breakdown-answer">
                                            <span class="breakdown-label">Your answer:</span>
                                            <span class="${isCorrect ? 'breakdown-correct-text' : 'breakdown-wrong-text'}">${q.options[answers[i]]}</span>
                                        </div>
                                        ${!isCorrect ? `
                                            <div class="breakdown-answer">
                                                <span class="breakdown-label">Correct answer:</span>
                                                <span class="breakdown-correct-text">${q.options[q.correct]}</span>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                <div class="quiz-results-footer">
                    ${!passed ? '<button class="btn btn-primary btn-large" id="btn-retake-quiz">🔄 Retake Quiz</button>' : ''}
                    <button class="btn ${passed ? 'btn-primary btn-large' : 'btn-secondary'}" id="btn-close-results">✨ Continue Learning</button>
                </div>
            </div>
        `;

        // Animate the score circle
        setTimeout(() => {
            const circle = modal.querySelector('.quiz-score-circle');
            if (circle) circle.classList.add('animate');
        }, 100);

        // Close
        document.getElementById('close-results-modal').addEventListener('click', () => {
            modal.classList.remove('visible');
            setTimeout(() => modal.remove(), 300);
        });

        document.getElementById('btn-close-results').addEventListener('click', () => {
            modal.classList.remove('visible');
            setTimeout(() => modal.remove(), 300);
        });

        // Retake
        document.getElementById('btn-retake-quiz')?.addEventListener('click', () => {
            modal.remove();
            setTimeout(() => openQuizModal(courseName, courseIndex => courseIndex, xpReward => baseXp), 100);
        });
    }
});
