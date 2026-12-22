/** The parts of the database the app can reach. Keep in step with supabase/migrations. */
export interface Database {
  public: {
    Tables: {
      people: ReadOnly<{ id: string; name: string }>;
      nights: ReadOnly<{ id: string; code: string; maker_id: string | null; ends_at: string }>;
      night_members: ReadOnly<{ person_id: string; night_id: string; joined_at: string }>;
      check_ins: ReadOnly<{ person_id: string; night_id: string; pub_id: string; ends_at: string }>;
      amenities: ReadOnly<{
        pub_id: string;
        name: string;
        is_special: boolean;
        added_at: string;
      }>;
      votes: ReadOnly<{ night_id: string; winner_id: string | null; ends_at: string }>;
      vote_options: ReadOnly<{ night_id: string; pub_id: string; added_at: string }>;
      ballots: ReadOnly<{ person_id: string; night_id: string; pub_id: string }>;
      pubs: ReadOnly<{
        id: string;
        town: string;
        name: string;
        area: string;
        address: string;
        postcode: string;
        latitude: number;
        longitude: number;
        position_is_exact: boolean;
      }>;
    };
    Views: {
      average_prices: {
        Row: {
          pub_id: string;
          pence: number;
          price_count: number;
          latest_pence: number;
          noted_at: string;
        };
        Relationships: [];
      };
      busy_now: {
        Row: {
          pub_id: string;
          level: 0 | 1 | 2 | 3;
          people: number;
          latest_level: 0 | 1 | 2 | 3;
          source: 'there' | 'phoned' | 'heard';
          noted_at: string;
          author_id: string | null;
        };
        Relationships: [];
      };
      usual_notes: {
        Row: {
          pub_id: string;
          day: number;
          band: 'day' | 'evening' | 'night' | 'late';
          level: 0 | 1 | 2 | 3;
        };
        Relationships: [];
      };
    };
    Functions: {
      join_night: {
        Args: { code: string; name?: string };
        Returns: 'joined' | 'wrong_code' | 'too_many_tries' | 'name_needed';
      };
      start_night: NoArgs<string | null>;
      start_first_night: {
        Args: { name: string };
        Returns: 'started' | 'name_needed' | 'too_many_starts' | 'too_many_nights';
      };
      make_sign_in_code: NoArgs<string>;
      sign_in_with_code: {
        Args: { code: string };
        Returns: 'signed_in' | 'not_a_code' | 'wrong_code' | 'too_many_tries';
      };
      my_favourites: NoArgs<string[] | null>;
      save_favourites: { Args: { pub_ids: string[] }; Returns: undefined };
      leave_night: NoArgs<undefined>;
      rename_me: { Args: { name: string }; Returns: undefined };
      mark_used: NoArgs<undefined>;
      delete_account: NoArgs<undefined>;
      add_amenity: {
        Args: { pub_id: string; name: string; is_special: boolean };
        Returns: boolean;
      };
      remove_amenity: { Args: { pub_id: string; name: string }; Returns: boolean };
      add_price: { Args: { pub_id: string; pence: number }; Returns: string };
      add_note: { Args: { pub_id: string; level: number; source: string }; Returns: string };
      undo_note: { Args: { note_id: string }; Returns: boolean };
      check_in: { Args: { pub_id: string }; Returns: boolean };
      check_out: NoArgs<undefined>;
      save_phone: { Args: { endpoint: string; p256dh: string; auth: string }; Returns: undefined };
      forget_phone: NoArgs<undefined>;
      start_vote: { Args: { pub_ids: string[] }; Returns: boolean };
      suggest_pub: { Args: { pub_id: string }; Returns: boolean };
      cast_vote: { Args: { pub_id: string | null }; Returns: boolean };
      close_vote: { Args: { winner_id: string }; Returns: boolean };
      clear_vote: NoArgs<boolean>;
      undo_price: { Args: { price_id: string }; Returns: boolean };
    };
  };
}

// Type aliases, because the client only accepts shapes that are assignable to Record<string, unknown>.
type ReadOnly<Row extends Record<string, unknown>> = {
  Row: Row;
  Insert: never;
  Update: never;
  Relationships: [];
};
type NoArgs<Returns> = { Args: Record<never, never>; Returns: Returns };
