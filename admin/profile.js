export function connectProfiles(doc,{onChange=()=>{}}={}) {
  const work=doc.getElementById('profileWork'),training=doc.getElementById('profileTraining');
  const title=doc.getElementById('profileHeading');
  const workPanel=doc.getElementById('workPanel'), trainingPanel=doc.getElementById('trainingPanel'), host=doc.getElementById('trainingFrameHost');
  let frame=null;
  function show(mode,notify=true) {
    const learning=mode==='training';
    if(learning&&!frame){
      frame=doc.createElement('iframe');
      frame.setAttribute('sandbox','allow-scripts allow-forms allow-downloads');
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.setAttribute('title','Учебная CRM — только вымышленные данные');
      frame.setAttribute('src','training/index.html');
      frame.className='training-frame';
      host.append(frame);
    }
    title.textContent=learning?'Учебный профиль':'Заявки';
    workPanel.hidden=learning;trainingPanel.hidden=!learning;
    work.setAttribute('aria-pressed',String(!learning));training.setAttribute('aria-pressed',String(learning));if(notify)onChange(mode);
  }
  work.onclick=()=>show('work');
  training.onclick=()=>show('training');
  function reset(){host.replaceChildren();frame=null;show('work',false)}
  reset();return {reset,show};
}
