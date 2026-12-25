import NextAuth from "next-auth";
declare module "next-auth"{
    interface Session{
        /** When the user signed in, in milliseconds. */
        authAt?:number;
        user:{
        id:string;
        name:string;
        email:string;
        role:string;
        };
    }
    interface User{
        id:string;
        role:string;
    }
    interface JWT{
        id:string;
        role:string;
    }
}