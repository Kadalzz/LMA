insert into public.categories (name, slug, color) values
  ('Civil Infrastructure', 'civil-infrastructure', 'blue'),
  ('Mining', 'mining', 'orange'),
  ('BIM & Digital Engineering', 'bim-digital-engineering', 'purple'),
  ('IT & Data', 'it-data', 'blue'),
  ('Health, Safety & Environment', 'hse', 'green'),
  ('Project Management', 'project-management', 'purple'),
  ('General Skills', 'general-skills', 'blue')
on conflict (slug) do nothing;

insert into public.courses (title, slug, description, category_id, level, status, duration_minutes, is_featured)
select v.title, v.slug, v.descr, c.id, v.lvl::public.course_level, 'published', v.dur, v.featured
from (values
  ('Civil 3D Basic for Infrastructure', 'civil-3d-basic', 'Learn the fundamentals of Civil 3D for road and infrastructure design.', 'civil-infrastructure', 'beginner', 390, true),
  ('BIM for Infrastructure Project', 'bim-infrastructure', 'Introduction to BIM workflow, modeling, and coordination for infrastructure.', 'bim-digital-engineering', 'intermediate', 320, false),
  ('Power BI for Project Monitoring', 'power-bi-monitoring', 'Create interactive dashboard for project monitoring and reporting.', 'it-data', 'intermediate', 250, false),
  ('Mining Road Design Fundamental', 'mining-road-design', 'Design and analysis of mining haul road based on best practice.', 'mining', 'beginner', 195, false),
  ('Project Safety Management', 'project-safety-management', 'Understand safety management system on construction and mining project.', 'hse', 'all_level', 240, false),
  ('LiDAR for Infrastructure Survey', 'lidar-survey', 'Data acquisition, processing, and applications for infrastructure.', 'civil-infrastructure', 'intermediate', 260, false),
  ('Road Geometric Design', 'road-geometric-design', 'Geometric design based on Bina Marga, AASHTO and best practice.', 'civil-infrastructure', 'intermediate', 310, false),
  ('Web Development Basic', 'web-development-basic', 'HTML, CSS, JavaScript and build simple web application with Supabase & GitHub.', 'it-data', 'beginner', 330, false)
) as v(title, slug, descr, cat, lvl, dur, featured)
join public.categories c on c.slug = v.cat
on conflict (slug) do nothing;

insert into public.modules (course_id, title, description, position)
select c.id, m.title, m.descr, m.pos
from (values
  ('Introduction to Civil 3D and Project Setup', 'Overview Civil 3D, user interface, project settings, coordinate system.', 1),
  ('Points, Surface and Alignment', 'Import survey data, create points, surface, alignment design and horizontal curve.', 2),
  ('Profile, Grading and Corridors', 'Create profile, profile view, subassembly, corridor modeling and feature lines.', 3),
  ('Earthworks and Quantity Takeoff', 'Create sample lines, calculate cut & fill, volume report and mass haul.', 4),
  ('Drainage Design (Culvert & Channel)', 'Create pipe network, culvert design, catchment and drainage analysis.', 5),
  ('Road Documentation and Sheet Production', 'Create plan, profile, cross section, quantity table and layout.', 6)
) as m(title, descr, pos)
cross join public.courses c
where c.slug = 'civil-3d-basic'
  and not exists (select 1 from public.modules x where x.course_id = c.id);

insert into public.modules (course_id, title, position)
select c.id, 'Module ' || g, g
from public.courses c
cross join generate_series(1, 4) g
where not exists (select 1 from public.modules x where x.course_id = c.id);

insert into public.lessons (module_id, title, type, duration_minutes, position)
select m.id, 'Lesson ' || g, 'video', 15, g
from public.modules m
cross join generate_series(1, 3) g
where not exists (select 1 from public.lessons x where x.module_id = m.id);

insert into public.learning_paths (title, slug, description, category_id, is_published)
select 'Civil 3D for Infrastructure Development', 'civil-3d-infrastructure',
       'A structured learning path from basic to advanced Civil 3D for infrastructure projects.', c.id, true
from public.categories c where c.slug = 'civil-infrastructure'
on conflict (slug) do nothing;

insert into public.learning_path_courses (path_id, course_id, level, position)
select p.id, c.id, v.lvl::public.path_level, v.pos
from (values ('civil-3d-basic', 'basic', 1), ('road-geometric-design', 'intermediate', 2), ('lidar-survey', 'advanced', 3))
  as v(slug, lvl, pos)
join public.courses c on c.slug = v.slug
cross join public.learning_paths p
where p.slug = 'civil-3d-infrastructure'
on conflict do nothing;

insert into public.live_sessions (course_id, title, description, level, starts_at, ends_at)
select c.id, v.title, v.descr, v.lvl::public.course_level,
       date_trunc('day', now()) + v.offset_days * interval '1 day' + interval '3 hour',
       date_trunc('day', now()) + v.offset_days * interval '1 day' + interval '5 hour'
from (values
  ('civil-3d-basic', 'Civil 3D Modeling for Highway Infrastructure', 'Pembahasan workflow pemodelan jalan tol menggunakan Civil 3D.', 'intermediate', 2),
  ('bim-infrastructure', 'BIM Coordination and Clash Detection', 'Teknik koordinasi model multidisiplin dan clash detection.', 'all_level', 4),
  ('power-bi-monitoring', 'Power BI for Project Monitoring', 'Pembuatan dashboard monitoring proyek berbasis data.', 'beginner', 8)
) as v(slug, title, descr, lvl, offset_days)
join public.courses c on c.slug = v.slug
where not exists (select 1 from public.live_sessions);

insert into public.assignments (course_id, title, description, type, due_at)
select c.id, v.title, v.descr, v.kind::public.work_type, date_trunc('day', now()) + v.offset_days * interval '1 day' + interval '16 hour 59 minute'
from (values
  ('civil-3d-basic', 'Design a Horizontal Alignment', 'Create a horizontal alignment based on the given topographic data.', 'individual', 3),
  ('civil-3d-basic', 'Corridor Modeling and Section View', 'Build a corridor model and create typical cross section.', 'individual', 6),
  ('bim-infrastructure', 'BIM Coordination Report', 'Analyze and identify clashes using Navisworks.', 'group', 9),
  ('power-bi-monitoring', 'Project Monitoring Dashboard', 'Create a Power BI dashboard using provided data.', 'individual', 11)
) as v(slug, title, descr, kind, offset_days)
join public.courses c on c.slug = v.slug
where not exists (select 1 from public.assignments);

insert into public.quizzes (course_id, title, description, time_limit_minutes, passing_score, due_at)
select c.id, v.title, v.descr, v.mins, v.pass, date_trunc('day', now()) + v.offset_days * interval '1 day' + interval '16 hour 59 minute'
from (values
  ('civil-3d-basic', 'Alignment and Horizontal Curve', 'Test your understanding of alignment design and stationing.', 30, 70, 5),
  ('mining-road-design', 'Mining Road Design', 'Test your knowledge on mining road geometric design.', 30, 70, 7),
  ('project-safety-management', 'Health, Safety and Environment', 'Test your understanding of HSE regulations.', 30, 75, 12)
) as v(slug, title, descr, mins, pass, offset_days)
join public.courses c on c.slug = v.slug
where not exists (select 1 from public.quizzes);

with q as (select id from public.quizzes where title = 'Alignment and Horizontal Curve' limit 1),
v (question, options, pos, correct) as (values
  ('Apa fungsi utama alignment dalam Civil 3D?', '["Menentukan sumbu horizontal jalan","Membuat surface","Menghitung volume","Mencetak layout"]', 1, 0),
  ('Superelevasi diterapkan pada bagian jalan berupa...', '["Tangent","Tikungan (curve)","Persimpangan","Jembatan"]', 2, 1)
),
ins as (
  insert into public.quiz_questions (quiz_id, question, options, position)
  select q.id, v.question, v.options::jsonb, v.pos
  from q, v
  where not exists (select 1 from public.quiz_questions x where x.quiz_id = q.id)
  returning id, question
)
insert into public.quiz_answer_keys (question_id, correct_option)
select ins.id, v.correct from ins join v using (question);

insert into public.announcements (title, body, category)
select v.title, v.body, v.category::public.announcement_category from (values
  ('New Course Available!', 'BIM for Infrastructure Project is now available.', 'news'),
  ('Maintenance Notice', 'LMS will be under maintenance this weekend (22:00 - 24:00).', 'maintenance'),
  ('Congrats!', '10 new certificates have been issued this week.', 'achievement')
) v(title, body, category)
where not exists (select 1 from public.announcements);

insert into public.help_articles (title, slug, category, body) values
  ('How to join a live session?', 'join-live-session', 'Live Sessions', 'Open the Live Session page, register to a session, then click Join Session when it starts.'),
  ('How to submit an assignment?', 'submit-assignment', 'Assignments', 'Open the assignment, upload your file, then click Submit.'),
  ('How to download my certificate?', 'download-certificate', 'Certificates', 'Open Certificates page and click Download on the certificate.'),
  ('I cannot access my course. What should I do?', 'cannot-access-course', 'Technical', 'Make sure you are enrolled and the course is published.'),
  ('How to reset my password?', 'reset-password', 'Account', 'Click "Forgot password" on the login page and follow the email instructions.')
on conflict (slug) do nothing;

insert into public.app_settings (key, value) values
  ('organization', '{"name":"PT. Lancarjaya Mandiri Abadi","website":"www.lmacontractor.com","email":"lms@lmacontractor.com","address":"Bekasi, Indonesia"}'),
  ('branding', '{"primary_color":"#0B5ED7","secondary_color":"#FF8A00"}'),
  ('preferences', '{"language":"en-US","timezone":"Asia/Jakarta","items_per_page":10,"guest_access":false,"maintenance_mode":false}')
on conflict (key) do nothing;

with v (quiz, question, options, pos, correct) as (values
  ('Mining Road Design', 'Lebar jalan angkut tambang dua lajur umumnya minimal berapa kali lebar truk terbesar?', '["1,5 kali","2 kali","3,5 kali","5 kali"]', 1, 2),
  ('Mining Road Design', 'Grade maksimum yang umum direkomendasikan untuk jalan angkut tambang adalah...', '["2-3%","8-10%","15-20%","25%"]', 2, 1),
  ('Mining Road Design', 'Fungsi utama safety berm pada jalan tambang adalah...', '["Drainase","Penahan kendaraan agar tidak keluar jalur","Penanda kecepatan","Tempat parkir"]', 3, 1),
  ('Health, Safety and Environment', 'Hierarki pengendalian risiko yang paling efektif adalah...', '["APD","Pengendalian administratif","Eliminasi","Rekayasa teknik"]', 1, 2),
  ('Health, Safety and Environment', 'JSA adalah singkatan dari...', '["Job Safety Analysis","Joint Safety Audit","Job Site Assessment","Joint Standard Approval"]', 2, 0),
  ('Health, Safety and Environment', 'Warna rambu yang menandakan larangan adalah...', '["Biru","Hijau","Merah","Kuning"]', 3, 2),
  ('Alignment and Horizontal Curve', 'Stationing pada alignment digunakan untuk...', '["Menandai jarak sepanjang sumbu jalan","Mengatur warna objek","Menghitung volume","Membuat layout cetak"]', 3, 0)
),
ins as (
  insert into public.quiz_questions (quiz_id, question, options, position)
  select q.id, v.question, v.options::jsonb, v.pos
  from v join public.quizzes q on q.title = v.quiz
  where not exists (select 1 from public.quiz_questions x where x.quiz_id = q.id and x.question = v.question)
  returning id, question
)
insert into public.quiz_answer_keys (question_id, correct_option)
select ins.id, v.correct from ins join v using (question);

insert into public.help_articles (title, slug, category, body) values
  ('Getting started with LMA LMS', 'getting-started', 'Getting Started', 'Sign in with your company email, open Courses to explore the catalog, then enroll in a course. Your progress is saved automatically and shown on the Dashboard.'),
  ('Navigating the dashboard', 'navigating-dashboard', 'Getting Started', 'The dashboard shows your enrolled courses, overall progress, learning path, upcoming schedule and the latest announcements.'),
  ('How does course progress work?', 'course-progress', 'Courses & Learning', 'Open a lesson and click "Complete & Continue". Progress is calculated from completed lessons. When every lesson is completed, the course is marked completed and a certificate is issued.'),
  ('Following a learning path', 'learning-path', 'Courses & Learning', 'Learning paths group courses by level. Finish every course in a level to unlock the next one.'),
  ('How are quizzes scored?', 'quiz-scoring', 'Assignments', 'Quizzes are scored automatically when you submit or when the timer runs out. Your best attempt is used for the certificate score.'),
  ('Verifying a certificate', 'verify-certificate', 'Certificates', 'Every certificate has a unique number. Anyone can verify it at /verify/<certificate number> without signing in.'),
  ('Supported browsers', 'supported-browsers', 'Technical', 'Use the latest version of Chrome, Edge, Firefox or Safari. Enable cookies so you stay signed in.'),
  ('Updating your profile', 'update-profile', 'Account', 'Open My Profile from the menu on your name to change your name, department, photo and password.'),
  ('Contacting the support team', 'contact-support', 'General', 'Submit a ticket from Help & Support. You will receive a notification whenever the ticket status changes.')
on conflict (slug) do nothing;
