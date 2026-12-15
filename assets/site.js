(function(){
    document.querySelectorAll('.gallery-thumbs img').forEach(function(thumb){
      thumb.addEventListener('click',function(){
        var main=document.getElementById('mainImage'); if(!main) return;
        main.src=thumb.src; if(thumb.alt) main.alt=thumb.alt;
        document.querySelectorAll('.gallery-thumbs img').forEach(function(x){x.classList.remove('active')});
        thumb.classList.add('active');
      });
    });
    var search=document.getElementById('categorySearch');
    if(search){search.addEventListener('input',function(){
      var q=search.value.toLowerCase().trim();
      document.querySelectorAll('.product-card').forEach(function(card){
        card.style.display=!q||card.textContent.toLowerCase().includes(q)?'':'none';
      });
    });}
  })();