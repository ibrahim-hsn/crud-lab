-- Paste into the Neon SQL Editor and click Run
CREATE TABLE IF NOT EXISTS loads (
  id           SERIAL PRIMARY KEY,
  load_no      VARCHAR(20)   NOT NULL UNIQUE,
  carrier_name VARCHAR(100)  NOT NULL,
  driver_phone VARCHAR(20)   NOT NULL,
  equipment    VARCHAR(20)   NOT NULL CHECK (equipment IN ('Dry Van','Reefer','Flatbed')),
  origin       VARCHAR(80)   NOT NULL,
  destination  VARCHAR(80)   NOT NULL,
  pickup_date  DATE          NOT NULL,
  rate         NUMERIC(10,2) NOT NULL CHECK (rate > 0),
  miles        INTEGER       NOT NULL CHECK (miles > 0),
  status       VARCHAR(20)   NOT NULL CHECK (status IN ('Booked','In Transit','Delivered','Cancelled'))
);

INSERT INTO loads
(load_no, carrier_name, driver_phone, equipment, origin, destination, pickup_date, rate, miles, status) VALUES
('DM-1001','Sample Carrier A','(555) 010-0001','Dry Van','Atlanta, GA','Dallas, TX','2026-12-14',2100,780,'Delivered'),
('DM-1002','Sample Carrier B','(555) 010-0002','Reefer','Chicago, IL','Columbus, OH','2026-12-16',1150,355,'In Transit'),
('DM-1003','Sample Carrier C','(555) 010-0003','Flatbed','Houston, TX','Memphis, TN','2026-12-18',1650,570,'Booked'),
('DM-1004','Sample Carrier A','(555) 010-0001','Dry Van','Dallas, TX','Nashville, TN','2026-12-19',1700,665,'Booked')
ON CONFLICT (load_no) DO NOTHING;
