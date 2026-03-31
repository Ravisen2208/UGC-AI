import { DollarSignIcon, FolderEditIcon, GalleryHorizontalEnd, MenuIcon, SparkleIcon, XIcon } from 'lucide-react';
import { GhostButton, PrimaryButton } from './Buttons';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { assets } from '../assets/assets';
import { useClerk, useUser, UserButton, useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import api from '../configs/axios';

export default function Navbar() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { openSignIn, openSignUp } = useClerk();

  const [isOpen, setIsOpen] = useState(false);

  const [Credits , setCredits] = useState(0);
  const {pathname} = useLocation();
  const { getToken} = useAuth();

  // 🔥 Disable scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto";
  }, [isOpen]);


  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Create', href: '/generate' },
    { name: 'Community', href: '/community' },
    { name: 'Plans', href: '/plans' },
  ];


  const getUserCredits = async () => {
    try{
      const token = await getToken()
      const {data} = await api.get('/api/user/credits',{headers:
        {Authorization:`Bearer ${token}`}}) 
        setCredits(data.credits)
    }catch(error:any){
      toast.error(error?.response?.data?.message || error.message)
    console.log(error);
    }
  }
    useEffect(()=>{
      if(user){
        (async()=> await getUserCredits())();
      }
    },[user,pathname])


  return (
    <motion.nav
      className='fixed top-5 left-0 right-0 z-50 px-4'
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 250, damping: 70 }}
    >
      <div className='max-w-6xl mx-auto flex items-center justify-between bg-black/50 backdrop-blur-md border border-white/10 rounded-2xl p-3'>
        
        {/* Logo */}
        <Link to="/" onClick={() => window.scrollTo(0, 0)}>
          <img src={assets.logo} alt="logo" className="h-8" />
        </Link>

        {/* Desktop Nav */}
        <div className='hidden md:flex items-center gap-8 text-sm font-medium text-gray-300'>
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              onClick={() => window.scrollTo(0, 0)}
              className="hover:text-white transition"
            >
              {link.name}
            </Link>
          ))}
        </div>

        {/* Auth Section */}
        {!user ? (
          <div className='hidden md:flex items-center gap-3'>
            <button
              onClick ={()=>openSignIn()}
              className='text-sm text-gray-300 hover:text-white transition'
            >
              Sign in
            </button>

            <PrimaryButton onClick={()=>openSignUp()}>
              Get Started
            </PrimaryButton>
          </div>
        ) : (
          <div className='flex gap-2 items-center'>
            <GhostButton
              onClick={() => navigate('/plans')}
              className='border-none text-gray-300'
            >
              Credits : {Credits}
            </GhostButton>

            <UserButton>
                <UserButton.MenuItems>
                    <UserButton.Action label = 'Generate' labelIcon={
                    <SparkleIcon size={14}/>} onClick={()=>navigate('/generate')} />
                    
                    <UserButton.Action label = 'My Generations' labelIcon={
                    <FolderEditIcon size={14}/>} onClick={()=>navigate('/my-generations')} />
                     
                    <UserButton.Action label = 'community' labelIcon={
                    <GalleryHorizontalEnd size={14}/>} onClick={()=>navigate('/community')} />

                    <UserButton.Action label = 'plans' labelIcon={
                    <DollarSignIcon size={14}/>} onClick={()=>navigate('/plans')} />

                </UserButton.MenuItems>
            </UserButton>
          </div>
        )}

        {/* Mobile Toggle */}
        <button onClick={() => setIsOpen(!isOpen)} className='md:hidden'>
          {isOpen ? <XIcon className='size-6' /> : <MenuIcon className='size-6' />}
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`fixed inset-0 flex flex-col items-center justify-center gap-6 text-lg font-medium bg-black/80 backdrop-blur-md z-40 transition-all duration-300 ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}>

        {navLinks.map((link) => (
          <Link
            key={link.name}
            to={link.href}
            onClick={() => {
              setIsOpen(false);
              window.scrollTo(0, 0);
            }}
          >
            {link.name}
          </Link>
        ))}

        {!user ? (
          <>
            <button
              onClick={() => {
                setIsOpen(false);
                openSignIn();
              }}
            >
              Sign in
            </button>

            <PrimaryButton
              onClick={() => {
                setIsOpen(false);
                openSignUp();
              }}
            >
              Get Started
            </PrimaryButton>
          </>
        ) : (
          <UserButton afterSignOutUrl="/" />
        )}

        <button
          onClick={() => setIsOpen(false)}
          className="rounded-md bg-white p-2 text-black"
        >
          <XIcon />
        </button>
      </div>
    </motion.nav>
  );
}