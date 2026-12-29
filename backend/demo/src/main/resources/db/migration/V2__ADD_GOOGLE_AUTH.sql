ALTER TABLE public.users
    ALTER COLUMN password DROP NOT NULL;

ALTER TABLE public.users
    ADD COLUMN auth_provider character varying(255) NOT NULL DEFAULT 'LOCAL';

ALTER TABLE public.users
    ADD COLUMN google_id character varying(255);

ALTER TABLE public.users
    ADD CONSTRAINT uk_users_google_id UNIQUE (google_id);

ALTER TABLE public.users
    DROP CONSTRAINT users_role_check;

ALTER TABLE public.users
    ADD CONSTRAINT users_role_check CHECK ((role)::text = ANY ((ARRAY['USER'::character varying, 'ADMIN'::character varying])::text[]));
