'use client';
import * as React from 'react';

/** A failed optional enquiry chunk must not remove the public page/contact route. */
export default class EnquiryBoundary extends React.Component<{children:React.ReactNode;fallback:React.ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}
