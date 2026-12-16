CREATE TABLE `room_replay_events` (
	`code` text NOT NULL,
	`seq` integer NOT NULL,
	`payload` text NOT NULL,
	PRIMARY KEY(`code`, `seq`)
);
