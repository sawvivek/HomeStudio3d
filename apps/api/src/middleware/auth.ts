import type { Request,Response,NextFunction } from 'express';
import jwt from 'jsonwebtoken';
export type AuthRequest = Request & { user?: {id:string;role:string} };
export function requireAuth(req:AuthRequest,res:Response,next:NextFunction){
  const header=req.headers.authorization; const token=header?.startsWith('Bearer ')?header.slice(7):null;
  if(!token) return res.status(401).json({error:'UNAUTHENTICATED'});
  try { req.user=jwt.verify(token,process.env.JWT_SECRET ?? '') as {id:string;role:string}; next(); }
  catch { return res.status(401).json({error:'INVALID_TOKEN'}); }
}
export function requireRole(...roles:string[]){return (req:AuthRequest,res:Response,next:NextFunction)=>{if(!req.user||!roles.includes(req.user.role))return res.status(403).json({error:'FORBIDDEN'});next();};}
