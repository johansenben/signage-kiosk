DELETE FROM groups;
DELETE FROM schedules;

INSERT INTO groups 
(group_id, name, url, schedule_type) 
VALUES
(1, 'test-schedules-1', 'url-1', 'fixed');

INSERT INTO schedules 
(url, group_id, schedule_type, day, time_type, time_start, duration, interval, interval_end) 
VALUES
('currentDate/currentTime', 1, 'date', currentDate(), 'fixed', currentMinutes(), 60, null, null), --current date and current time
('currentDate/endOfDuration', 1, 'date', currentDate(), 'fixed', currentMinutes() + 60, 60, null, null), --current date, end of duration
('currentDate/endOfDuration+1', 1, 'date', currentDate(), 'fixed', currentMinutes() + 61, 60, null, null), --current date, 1 minute after end of duration
('wrongDate/currentTime', 1, 'date', '2026-12-01', 'fixed', currentMinutes(), 60, null, null), --wrong date, current time

('currentWeekday/currentTime', 1, 'weekly', currentWeekDay(), 'fixed', currentMinutes(), 60, null, null), --current weekday, current time
('wrongWeekday/currentTime', 1, 'weekly', '2', 'fixed', currentMinutes(), 60, null, null), --wrong weekday, current time

('daily/correctTime', 1, 'daily', null, 'fixed', currentMinutes(), 60, null, null), --daily, current time

('daily/startInt', 1, 'daily', null, 'interval', currentMinutes(), 30, 60, currentMinutes() + 360), --daily, start of interval
('daily/endInt', 1, 'daily', null, 'interval', currentMinutes() + 30, 30, 60, currentMinutes() + 360), --daily, end of interval
('daily/endInt+1', 1, 'daily', null, 'interval', currentMinutes() + 31, 30, 60, currentMinutes() + 360), --daily, 1 minute after end of interval
('daily/startNextInt', 1, 'daily', null, 'interval', currentMinutes() + 60, 30, 60, currentMinutes() + 360) --daily, start of next interval