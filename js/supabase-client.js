/**
 * Supabase Integration
 * Replace the values below with your actual Supabase project URL and Anon Key.
 */

const SUPABASE_URL = 'https://uavaxxslukdbfrmsjjkg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhdmF4eHNsdWtkYmZybXNqamtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzMTAwNTAsImV4cCI6MjA5Nzg4NjA1MH0.cF86InqNV4aTL_B4Lh4rkIjP1GiFDi6VQR0Ughr1FHc';

// Initialize the Supabase client with sessionStorage (so login does not persist automatically across sessions)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: window.sessionStorage
    }
});

const SupabaseAPI = {
    /**
     * User Signup
     */
    async signupUser(fullName, phone, email, password) {
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: fullName,
                    phone: phone
                }
            }
        });

        if (error) {
            console.error("Supabase Signup Error object:", error);
            let errMsg = error.message || error.error_description || error.msg;
            if (!errMsg || errMsg === '{}' || errMsg === '[object Object]') {
                errMsg = JSON.stringify(error);
            }
            if (errMsg === '{}') errMsg = "Signup failed: Server returned an empty error. Check API credentials or network.";
            throw new Error(errMsg);
        }

        // Supabase sends the OTP email automatically by default upon signup.
        return { success: true, message: 'Signup successful. Please check your email for the OTP.' };
    },

    /**
     * User Login
     */
    async loginUser(email, password) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            console.error("Supabase Login Error object:", error);
            let errMsg = error.message || error.error_description || error.msg;
            if (!errMsg || errMsg === '{}' || errMsg === '[object Object]') {
                errMsg = JSON.stringify(error);
            }
            if (errMsg === '{}') errMsg = "Login failed: Server returned an empty error.";
            throw new Error(errMsg);
        }
        return { success: true, message: 'Login successful.' };
    },

    /**
     * Verify OTP
     * Supabase uses the 'verifyOtp' method for email verification.
     */
    async verifyOTP(email, otpCode) {
        const { data: { session }, error } = await supabaseClient.auth.verifyOtp({
            email,
            token: otpCode,
            type: 'signup' // or 'email' depending on how you configured it
        });

        if (error) {
            console.error("Supabase OTP Error object:", error);
            let errMsg = error.message || error.error_description || error.msg;
            if (!errMsg || errMsg === '{}' || errMsg === '[object Object]') {
                errMsg = JSON.stringify(error);
            }
            if (errMsg === '{}') errMsg = "Verification failed: Server returned an empty error.";
            throw new Error(errMsg);
        }
        return { success: true, message: 'Account verified successfully.' };
    },

    /**
     * Get Current Session
     */
    async getSession() {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error) throw error;
        return session;
    },

    /**
     * Logout User
     */
    async logoutUser() {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
        return { success: true };
    },

    /**
     * Auth State Listener
     */
    onAuthStateChange(callback) {
        supabaseClient.auth.onAuthStateChange((event, session) => {
            callback(event, session);
        });
    }
};

window.supabaseAPI = SupabaseAPI;
