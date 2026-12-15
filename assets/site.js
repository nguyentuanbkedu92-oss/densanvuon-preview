(function(){
    document.querySelectorAll('.gallery-thumbs img').forEach(function(thumb){
      thumb.addEventListener('click',function(){
        var main=document.getElementById('mainImage'); if(!main) return;
        main.src=thumb.src; if(thumb.alt) main.alt=thumb.alt;
        document.querySelectorAll('.gallery-thumbs img').forEach(function(x){x.classList.remove('active')});
        thumb.classList.add('active');
      });
    });
    document.querySelectorAll('[data-card-grid]').forEach(function(grid){
      var cards=[].slice.call(grid.children), limit=parseInt(grid.getAttribute('data-card-grid')||'24',10), shown=limit;
      var button=document.querySelector('[data-load-more="'+grid.id+'"]');
      function render(){cards.forEach(function(card,i){card.style.display=i<shown?'':'none'}); if(button)button.style.display=shown<cards.length?'block':'none';}
      if(button)button.addEventListener('click',function(){shown+=limit;render();});
      render();
      var searchId=grid.getAttribute('data-search'); var search=searchId&&document.getElementById(searchId);
      if(search)search.addEventListener('input',function(){var q=search.value.toLowerCase().trim(); if(!q){render();return;} cards.forEach(function(card){card.style.display=card.textContent.toLowerCase().includes(q)?'':'none'}); if(button)button.style.display='none';});
    });
  })();