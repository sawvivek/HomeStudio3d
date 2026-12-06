import { Router } from 'express';
import { prisma } from '../server.js';
const router=Router();
router.get('/projects',async(_req,res,next)=>{try{const projects=await prisma.project.findMany({where:{published:true},include:{units:{where:{published:true},orderBy:{name:'asc'},select:{id:true,name:true,configuration:true,areaSqFt:true,basePricePaise:true}}}});res.json({projects});}catch(e){next(e);}});
router.get('/units/:id',async(req,res,next)=>{try{const unit=await prisma.unit.findUnique({where:{id:req.params.id},include:{project:true,rooms:{orderBy:{sortOrder:'asc'},include:{surfaces:{include:{defaultFinish:true,compatible:{where:{finish:{active:true}},include:{finish:true}}}}}}}});if(!unit||!unit.published)return res.status(404).json({error:'NOT_FOUND'});res.json({unit});}catch(e){next(e);}});
router.get('/finishes',async(_req,res,next)=>{try{const finishes=await prisma.finish.findMany({where:{active:true},orderBy:{name:'asc'}});res.json({finishes});}catch(e){next(e);}});
router.get('/surfaces/:id/finishes',async(req,res,next)=>{try{const surface=await prisma.surface.findUnique({where:{id:req.params.id},include:{compatible:{where:{finish:{active:true}},include:{finish:true}}}});if(!surface)return res.status(404).json({error:'NOT_FOUND'});res.json({finishes:surface.compatible.map(x=>x.finish)});}catch(e){next(e);}});
export default router;
